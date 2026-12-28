import { query, withTransaction } from '../db';
import { createInvoiceForOrder, isQuickBooksConnected } from '../quickbooks';
import { isResendConfigured, sendOrderConfirmationEmail } from '../email';
import { isMethodEnabled, isPeerPayment, type PaymentMethod } from '../payment-methods';
import { getPaymentSettings } from './payment-settings';
import { isShipStationConnected, sendOrderToShipStation } from '../shipstation';

export type OrderLineInput = { productId: string; size: string; quantity: number };
export type AddressInput = { name: string; line1: string; city: string; region: string; postalCode: string; country: string };
export type CreateOrderInput = { email: string; name: string; address: AddressInput; lines: OrderLineInput[]; paymentMethod?: PaymentMethod };

export type OrderRecord = {
  id: string;
  order_number: string;
  status: string;
  payment_method: PaymentMethod;
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  quickbooks_invoice_id: string | null;
  quickbooks_payment_link: string | null;
  created_at: string;
  customer_email: string;
  customer_name: string;
  items: { product_id: string; variant_size: string; product_name: string; quantity: number; unit_price_cents: number }[];
};

const FREE_SHIPPING_THRESHOLD_CENTS = 15000;
const FLAT_SHIPPING_CENTS = 995;

function generateOrderNumber(): string {
  return 'AC-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
}

/**
 * Creates a real order: validates and decrements live inventory inside one transaction, then
 * (best-effort, outside the transaction) creates and emails a QuickBooks invoice for ACH payment.
 * Zelle and Venmo orders skip QuickBooks: they start as `awaiting_payment` and the confirmation email carries the payment instructions.
 * Throws with a customer-facing message on any validation failure (unknown item, insufficient stock).
 */
export async function createOrder(input: CreateOrderInput): Promise<OrderRecord> {
  if (!input.lines.length) throw new Error('Your cart is empty.');

  const orderNumber = generateOrderNumber();
  const paymentMethod: PaymentMethod = input.paymentMethod ?? 'ach';
  const { settings: paymentSettings } = await getPaymentSettings();
  if (!isMethodEnabled(paymentMethod, paymentSettings)) throw new Error('That payment method is not available right now. Please choose another.');

  const { orderId, lineDetails, subtotalCents, shippingCents } = await withTransaction(async run => {
    const items: { product_id: string; variant_size: string; product_name: string; quantity: number; unit_price_cents: number }[] = [];
    let subtotal = 0;
    for (const line of input.lines) {
      const [row] = await run<{ price_cents: number; stock: number; product_name: string }>(
        'select price_cents, stock, product_name from inventory_items where product_id=$1 and variant_size=$2 for update',
        [line.productId, line.size],
      );
      if (!row) throw new Error(`${line.productId} (${line.size}) is not available.`);
      if (row.stock < line.quantity) throw new Error(`${row.product_name} ${line.size}: only ${row.stock} available.`);
      items.push({ product_id: line.productId, variant_size: line.size, product_name: row.product_name, quantity: line.quantity, unit_price_cents: row.price_cents });
      subtotal += row.price_cents * line.quantity;
    }
    for (const line of input.lines) {
      await run('update inventory_items set stock = stock - $1, updated_at = now() where product_id=$2 and variant_size=$3', [line.quantity, line.productId, line.size]);
      await run('insert into inventory_movements (product_id, variant_size, direction, quantity, reason, order_number) values ($1,$2,\'out\',$3,\'order\',$4)', [line.productId, line.size, line.quantity, orderNumber]);
    }

    const [customer] = await run<{ id: string }>(
      `insert into customers (email, name) values ($1,$2) on conflict (email) do update set name=excluded.name returning id`,
      [input.email, input.name],
    );
    const [address] = await run<{ id: string }>(
      `insert into addresses (customer_id, name, line1, city, region, postal_code, country) values ($1,$2,$3,$4,$5,$6,$7) returning id`,
      [customer.id, input.address.name, input.address.line1, input.address.city, input.address.region, input.address.postalCode, input.address.country],
    );

    const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : FLAT_SHIPPING_CENTS;
    const total = subtotal + shipping;
    const [order] = await run<{ id: string }>(
      `insert into orders (order_number, customer_id, address_id, subtotal_cents, shipping_cents, total_cents, payment_method, status) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
      [orderNumber, customer.id, address.id, subtotal, shipping, total, paymentMethod, isPeerPayment(paymentMethod) ? 'awaiting_payment' : 'awaiting_invoice'],
    );
    for (const item of items) {
      await run('insert into order_items (order_id, product_id, variant_size, product_name, quantity, unit_price_cents) values ($1,$2,$3,$4,$5,$6)', [order.id, item.product_id, item.variant_size, item.product_name, item.quantity, item.unit_price_cents]);
    }
    return { orderId: order.id, lineDetails: items, subtotalCents: subtotal, shippingCents: shipping };
  });

  if (paymentMethod === 'ach' && await isQuickBooksConnected()) {
    try {
      const invoice = await createInvoiceForOrder({
        customerEmail: input.email,
        customerName: input.name,
        orderNumber,
        lines: lineDetails.map(item => ({ description: `${item.product_name} — ${item.variant_size} × ${item.quantity}`, quantity: item.quantity, unitPriceCents: item.unit_price_cents })),
        shippingCents,
      });
      await query('update orders set status=\'invoiced\', quickbooks_invoice_id=$1, quickbooks_invoice_doc_number=$2, quickbooks_payment_link=$3, updated_at=now() where id=$4', [invoice.invoiceId, invoice.docNumber, invoice.paymentLink, orderId]);
    } catch (error) {
      // Order and inventory are already committed; invoicing can be retried from /admin/live-orders.
      await query('update orders set status=\'awaiting_invoice\', updated_at=now() where id=$1', [orderId]);
      console.error('QuickBooks invoice creation failed for order', orderNumber, error);
    }
  }

  const created = await getOrderByNumber(orderNumber);
  if (!created) throw new Error('Order was created but could not be read back.');

  if (isResendConfigured()) {
    try {
      await sendOrderConfirmationEmail(input.email, { orderNumber, totalCents: created.total_cents, paymentLink: created.quickbooks_payment_link, paymentMethod, paymentSettings });
    } catch (error) {
      // Order is already committed; this is best-effort and never blocks checkout.
      console.error('Failed to send order confirmation email for', orderNumber, error);
    }
  }

  return created;
}

export async function getOrderByNumber(orderNumber: string): Promise<OrderRecord | null> {
  const [order] = await query<any>(
    `select o.*, c.email as customer_email, c.name as customer_name from orders o join customers c on c.id = o.customer_id where o.order_number = $1`,
    [orderNumber],
  );
  if (!order) return null;
  const items = await query('select product_id, variant_size, product_name, quantity, unit_price_cents from order_items where order_id=$1', [order.id]);
  return { ...order, items };
}

export async function listOrders(limit = 100): Promise<OrderRecord[]> {
  const orders = await query<any>(
    `select o.*, c.email as customer_email, c.name as customer_name from orders o join customers c on c.id = o.customer_id order by o.created_at desc limit $1`,
    [limit],
  );
  const items = await query<any>('select order_id, product_id, variant_size, product_name, quantity, unit_price_cents from order_items');
  return orders.map(order => ({ ...order, items: items.filter(i => i.order_id === order.id) }));
}

export async function setOrderStatus(orderNumber: string, status: string): Promise<void> {
  const updated = await query('update orders set status=$1, updated_at=now() where order_number=$2 returning id', [status, orderNumber]);
  if (!updated.length) throw new Error('Order not found.');
}

/**
 * The one action an admin takes on an order, regardless of payment method: they've checked for
 * themselves that the payment actually arrived (bank statement, Zelle/Venmo app, or QuickBooks
 * invoice) and approve it for fulfillment. This is the hand-off point to ShipStation.
 */
export async function approveOrder(orderNumber: string): Promise<void> {
  await setOrderStatus(orderNumber, 'approved');
  if (await isShipStationConnected()) await sendOrderToShipStation(orderNumber);
}

export async function markOrderPaidByInvoiceId(invoiceId: string): Promise<void> {
  await query('update orders set status=\'paid\', updated_at=now() where quickbooks_invoice_id=$1 and status != \'paid\'', [invoiceId]);
}

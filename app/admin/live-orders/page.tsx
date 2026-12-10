'use client';
import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { ExternalLink } from 'lucide-react';

type OrderItem = { product_id: string; variant_size: string; product_name: string; quantity: number; unit_price_cents: number };
type Order = { order_number: string; status: string; customer_email: string; customer_name: string; subtotal_cents: number; shipping_cents: number; total_cents: number; quickbooks_payment_link: string | null; payment_method?: 'ach' | 'zelle' | 'venmo'; created_at: string; items: OrderItem[] };

const STATUSES = ['awaiting_invoice', 'invoiced', 'awaiting_payment', 'paid', 'fulfilled', 'cancelled'] as const;
const STATUS_LABELS: Record<string, string> = { awaiting_invoice: 'Awaiting invoice', invoiced: 'Invoice sent', awaiting_payment: 'Awaiting Zelle/Venmo payment', paid: 'Paid', fulfilled: 'Shipped', cancelled: 'Cancelled' };
const money = (cents: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);

export default function LiveOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [configured, setConfigured] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    fetch('/api/admin/live-orders').then(async r => { setAuthRequired(r.status === 401); return r.json(); }).then(d => { setOrders(d.orders ?? []); setConfigured(d.configured !== false); }).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const updateStatus = async (orderNumber: string, status: string) => {
    await fetch('/api/admin/live-orders', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderNumber, status }) });
    load();
  };

  return (
    <AdminShell title="Orders" subtitle="Every real order placed on your website" live>
      {authRequired && <div className="admin-demo-notice">Sign-in isn't fully set up yet, so this page can't check who you are. Ask whoever built your site to finish the admin login setup (see docs/BACKEND_SETUP.md).</div>}
      {!authRequired && !configured && <div className="admin-demo-notice">Your website isn't connected to its order database yet, so there's nothing to show here. Ask whoever built your site to finish that connection (see docs/BACKEND_SETUP.md) — orders will start appearing automatically once it's done.</div>}
      {loading ? <p>Loading…</p> : !orders.length ? <p>No orders yet — they'll show up here as soon as a customer checks out.</p> : (
        <div className="admin-rail-bottom" style={{ display: 'block' }}>
          {orders.map(order => (
            <div key={order.order_number} className="panel" style={{ marginBottom: 12, padding: 16 }}>
              <div className="row between">
                <div>
                  <strong>{order.order_number}</strong>
                  <div className="muted">{order.customer_name} · {order.customer_email}</div>
                  <div className="muted">{new Date(order.created_at).toLocaleString()}</div>
                  <div className="muted">Payment: {order.payment_method === 'zelle' ? 'Zelle (match the order number in the memo)' : order.payment_method === 'venmo' ? 'Venmo (match the order number in the payment note)' : 'ACH bank transfer'}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <strong>{money(order.total_cents)}</strong>
                  <div>
                    <select value={order.status} onChange={e => updateStatus(order.order_number, e.target.value)}>
                      {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <ul style={{ marginTop: 8 }}>
                {order.items.map((item, i) => <li key={i}>{item.product_name} · {item.variant_size} × {item.quantity} — {money(item.unit_price_cents * item.quantity)}</li>)}
              </ul>
              {order.quickbooks_payment_link && (
                <a href={order.quickbooks_payment_link} target="_blank" rel="noreferrer" className="text-link">View QuickBooks invoice <ExternalLink size={14} /></a>
              )}
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  );
}

import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/lib/db';
import { createOrder } from '@/lib/backend/orders';
import { isPaymentMethod } from '@/lib/payment-methods';

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Live ordering is not configured yet.' }, { status: 503 });
  }
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  const { email, name, address, lines, paymentMethod } = body ?? {};
  if (typeof email !== 'string' || !email.includes('@')) return NextResponse.json({ error: 'A valid email address is required.' }, { status: 400 });
  if (typeof name !== 'string' || !name.trim()) return NextResponse.json({ error: 'A name is required.' }, { status: 400 });
  if (!address || typeof address !== 'object') return NextResponse.json({ error: 'A shipping address is required.' }, { status: 400 });
  if (paymentMethod !== undefined && !isPaymentMethod(paymentMethod)) return NextResponse.json({ error: 'Unsupported payment method.' }, { status: 400 });
  if (!Array.isArray(lines) || !lines.length) return NextResponse.json({ error: 'Your cart is empty.' }, { status: 400 });

  try {
    const order = await createOrder({
      email: email.trim().toLowerCase(),
      name: name.trim(),
      paymentMethod: isPaymentMethod(paymentMethod) ? paymentMethod : 'ach',
      address: {
        name: String(address.name ?? name).trim(),
        line1: String(address.line1 ?? '').trim(),
        city: String(address.city ?? '').trim(),
        region: String(address.region ?? '').trim(),
        postalCode: String(address.postalCode ?? '').trim(),
        country: String(address.country ?? 'US').trim(),
      },
      lines: lines.map((line: any) => ({ productId: String(line.productId ?? line.id ?? ''), size: String(line.size ?? ''), quantity: Number(line.quantity ?? 0) })),
    });
    return NextResponse.json({ order });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to place your order.' }, { status: 400 });
  }
}

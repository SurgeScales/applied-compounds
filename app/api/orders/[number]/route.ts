import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/lib/db';
import { getOrderByNumber } from '@/lib/backend/orders';

export async function GET(_request: NextRequest, { params }: { params: Promise<{ number: string }> }) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: 'Live ordering is not configured yet.' }, { status: 503 });
  const { number } = await params;
  const order = await getOrderByNumber(number);
  if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  return NextResponse.json({ order });
}

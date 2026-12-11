import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/admin-session';
import { isDatabaseConfigured } from '@/lib/db';
import { approveOrder, listOrders, setOrderStatus } from '@/lib/backend/orders';

export async function GET(request: NextRequest) {
  if (!(await requireAdminSession(request))) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  if (!isDatabaseConfigured()) return NextResponse.json({ orders: [], configured: false });
  const orders = await listOrders();
  return NextResponse.json({ orders, configured: true });
}

export async function PATCH(request: NextRequest) {
  if (!(await requireAdminSession(request))) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  if (!isDatabaseConfigured()) return NextResponse.json({ error: 'Live ordering is not configured yet.' }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  const orderNumber = String(body?.orderNumber ?? '');
  if (!orderNumber) return NextResponse.json({ error: 'A valid order number is required.' }, { status: 400 });
  try {
    if (body?.action === 'approve') {
      await approveOrder(orderNumber);
    } else {
      const status = String(body?.status ?? '');
      if (!['awaiting_invoice', 'invoiced', 'awaiting_payment', 'paid', 'approved', 'fulfilled', 'cancelled'].includes(status)) {
        return NextResponse.json({ error: 'A valid status is required.' }, { status: 400 });
      }
      await setOrderStatus(orderNumber, status);
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to update order.' }, { status: 400 });
  }
}

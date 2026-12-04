import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/admin-session';
import { isDatabaseConfigured } from '@/lib/db';
import { adjustInventoryStock, listInventory, setInventoryPrice } from '@/lib/backend/inventory';

export async function GET(request: NextRequest) {
  if (!(await requireAdminSession(request))) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  if (!isDatabaseConfigured()) return NextResponse.json({ items: [], configured: false });
  const items = await listInventory();
  return NextResponse.json({ items, configured: true });
}

export async function PATCH(request: NextRequest) {
  if (!(await requireAdminSession(request))) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  if (!isDatabaseConfigured()) return NextResponse.json({ error: 'The live backend is not configured yet.' }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  const productId = String(body?.productId ?? ''), variantSize = String(body?.variantSize ?? '');
  if (!productId || !variantSize) return NextResponse.json({ error: 'productId and variantSize are required.' }, { status: 400 });
  try {
    if (body.stock !== undefined) await adjustInventoryStock(productId, variantSize, Number(body.stock), 'adjustment');
    if (body.priceCents !== undefined) await setInventoryPrice(productId, variantSize, Number(body.priceCents));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to update inventory.' }, { status: 400 });
  }
}

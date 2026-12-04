import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/lib/db';
import { getInvoiceBalanceCents, verifyWebhookSignature } from '@/lib/quickbooks';
import { markOrderPaidByInvoiceId } from '@/lib/backend/orders';

/** QuickBooks calls this when an Invoice changes; configure the URL in the Intuit developer dashboard. */
export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get('intuit-signature');
  if (!(await verifyWebhookSignature(rawBody, signature))) return NextResponse.json({ error: 'Invalid signature.' }, { status: 401 });
  if (!isDatabaseConfigured()) return NextResponse.json({ ok: true });

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 });
  }

  const invoiceIds = (payload.eventNotifications ?? [])
    .flatMap((n: any) => n.dataChangeEvent?.entities ?? [])
    .filter((e: any) => e.name === 'Invoice')
    .map((e: any) => String(e.id));

  for (const invoiceId of new Set<string>(invoiceIds)) {
    try {
      const balanceCents = await getInvoiceBalanceCents(invoiceId);
      if (balanceCents <= 0) await markOrderPaidByInvoiceId(invoiceId);
    } catch (error) {
      console.error('Failed to process QuickBooks webhook for invoice', invoiceId, error);
    }
  }
  return NextResponse.json({ ok: true });
}

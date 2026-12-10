import { NextResponse } from 'next/server';
import { getPaymentSettings } from '@/lib/backend/payment-settings';

export const dynamic = 'force-dynamic';

/** Public: the Zelle and Venmo details customers pay to. Contains nothing that is not shown at checkout. */
export async function GET() {
  const { settings, source } = await getPaymentSettings();
  return NextResponse.json({ settings, source });
}

import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/admin-session';
import { isDatabaseConfigured } from '@/lib/db';
import { getPaymentSettings, savePaymentSettings } from '@/lib/backend/payment-settings';
import { normalizePaymentSettings, validatePaymentSettings } from '@/lib/payment-settings';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) return NextResponse.json({ configured: false });
  if (!(await requireAdminSession(request))) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  const { settings, source } = await getPaymentSettings();
  return NextResponse.json({ configured: true, settings, source });
}

export async function PUT(request: NextRequest) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: 'The database is not connected yet.', configured: false }, { status: 503 });
  if (!(await requireAdminSession(request))) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 }); }
  const settings = normalizePaymentSettings((body as { settings?: unknown } | null)?.settings);
  const problem = validatePaymentSettings(settings);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  try {
    await savePaymentSettings(settings);
  } catch (error) {
    console.error('Saving payment settings failed', error);
    return NextResponse.json({ error: 'Unable to save. If this is a new setup, run the database migration (npm run db:migrate) and try again.' }, { status: 500 });
  }
  return NextResponse.json({ configured: true, settings, source: 'database' });
}

import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/lib/db';
import { requestPasswordReset } from '@/lib/backend/customer-auth';

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: 'Live accounts are not configured yet.' }, { status: 503 });
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  const email = String(body?.email ?? '');
  if (!email.includes('@')) return NextResponse.json({ error: 'A valid email address is required.' }, { status: 400 });
  await requestPasswordReset(email);
  // Always a generic success — never reveal whether an account exists for this email.
  return NextResponse.json({ ok: true });
}

import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/lib/db';
import { resetPassword } from '@/lib/backend/customer-auth';

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: 'Live accounts are not configured yet.' }, { status: 503 });
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  const token = String(body?.token ?? ''), password = String(body?.password ?? '');
  if (!token) return NextResponse.json({ error: 'Missing reset token.' }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });
  try {
    await resetPassword(token, password);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to reset your password.' }, { status: 400 });
  }
}

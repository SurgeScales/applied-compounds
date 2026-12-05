import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/lib/db';
import { verifyEmailToken } from '@/lib/backend/customer-auth';

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: 'Live accounts are not configured yet.' }, { status: 503 });
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  const token = String(body?.token ?? '');
  if (!token) return NextResponse.json({ error: 'Missing verification token.' }, { status: 400 });
  try {
    await verifyEmailToken(token);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to verify your email.' }, { status: 400 });
  }
}

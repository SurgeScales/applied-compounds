import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/lib/db';
import { registerCustomer } from '@/lib/backend/customer-auth';
import { createCustomerSessionToken, CUSTOMER_SESSION_COOKIE, CUSTOMER_SESSION_MAX_AGE_SECONDS } from '@/lib/customer-session';

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: 'Live accounts are not configured yet.' }, { status: 503 });
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  const email = String(body?.email ?? ''), name = String(body?.name ?? '').trim(), password = String(body?.password ?? '');
  if (!email.includes('@')) return NextResponse.json({ error: 'A valid email address is required.' }, { status: 400 });
  if (!name) return NextResponse.json({ error: 'A name is required.' }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });

  try {
    const customer = await registerCustomer({ name, email, password });
    const token = await createCustomerSessionToken(customer.id, customer.email);
    const response = NextResponse.json({ customer });
    response.cookies.set(CUSTOMER_SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: CUSTOMER_SESSION_MAX_AGE_SECONDS });
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to create your account.' }, { status: 400 });
  }
}

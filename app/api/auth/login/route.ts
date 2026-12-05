import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/lib/db';
import { loginCustomer } from '@/lib/backend/customer-auth';
import { createCustomerSessionToken, CUSTOMER_SESSION_COOKIE, CUSTOMER_SESSION_MAX_AGE_SECONDS } from '@/lib/customer-session';

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) return NextResponse.json({ error: 'Live accounts are not configured yet.' }, { status: 503 });
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }
  const email = String(body?.email ?? ''), password = String(body?.password ?? '');
  if (!email || !password) return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });

  try {
    const customer = await loginCustomer(email, password);
    const token = await createCustomerSessionToken(customer.id, customer.email);
    const response = NextResponse.json({ customer });
    response.cookies.set(CUSTOMER_SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: CUSTOMER_SESSION_MAX_AGE_SECONDS });
    return response;
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to sign in.' }, { status: 401 });
  }
}

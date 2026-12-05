import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/lib/db';
import { requireCustomerSession } from '@/lib/customer-session';
import { getCustomerById } from '@/lib/backend/customer-auth';

export async function GET(request: NextRequest) {
  if (!isDatabaseConfigured()) return NextResponse.json({ customer: null });
  const session = await requireCustomerSession(request);
  if (!session) return NextResponse.json({ customer: null });
  const customer = await getCustomerById(session.customerId);
  return NextResponse.json({ customer });
}

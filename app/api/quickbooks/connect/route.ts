import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/admin-session';
import { getAuthorizationUrl, isQuickBooksAppConfigured } from '@/lib/quickbooks';

/** Admin-only: redirects to QuickBooks' OAuth consent screen to connect the company. */
export async function GET(request: NextRequest) {
  if (!(await requireAdminSession(request))) return NextResponse.json({ error: 'Not authenticated.' }, { status: 401 });
  if (!isQuickBooksAppConfigured()) return NextResponse.json({ error: 'QB_CLIENT_ID, QB_CLIENT_SECRET and QB_REDIRECT_URI must be set first — see docs/BACKEND_SETUP.md.' }, { status: 503 });
  const state = crypto.randomUUID();
  const response = NextResponse.redirect(getAuthorizationUrl(state));
  response.cookies.set('qb_oauth_state', state, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 600 });
  return response;
}

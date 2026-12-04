import { NextRequest, NextResponse } from 'next/server';
import { exchangeCodeForTokens } from '@/lib/quickbooks';

/** QuickBooks redirects here after the admin approves the connection in /api/quickbooks/connect. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get('code');
  const realmId = url.searchParams.get('realmId');
  const state = url.searchParams.get('state');
  const expectedState = request.cookies.get('qb_oauth_state')?.value;
  if (!code || !realmId) return NextResponse.redirect(new URL('/admin/settings?quickbooks=missing_params', request.url));
  if (!expectedState || state !== expectedState) return NextResponse.redirect(new URL('/admin/settings?quickbooks=invalid_state', request.url));
  try {
    await exchangeCodeForTokens(code, realmId);
    const response = NextResponse.redirect(new URL('/admin/settings?quickbooks=connected', request.url));
    response.cookies.set('qb_oauth_state', '', { maxAge: 0, path: '/' });
    return response;
  } catch (error) {
    console.error('QuickBooks OAuth callback failed', error);
    return NextResponse.redirect(new URL('/admin/settings?quickbooks=error', request.url));
  }
}

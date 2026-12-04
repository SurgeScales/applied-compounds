import { NextRequest, NextResponse } from 'next/server';
import { readSessionCookie, verifyAdminSessionToken } from '@/lib/admin-session';

const PUBLIC_ADMIN_PATHS = new Set(['/admin/auth']);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC_ADMIN_PATHS.has(pathname)) return NextResponse.next();

  const adminConfigured = !!(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD && process.env.ADMIN_SESSION_SECRET);
  if (!adminConfigured) {
    // Unconfigured: fail open in development (so local work isn't blocked), fail closed in production.
    if (process.env.NODE_ENV !== 'production') return NextResponse.next();
    return NextResponse.redirect(new URL('/admin/auth', request.url));
  }

  const token = readSessionCookie(request.headers.get('cookie'));
  const session = await verifyAdminSessionToken(token);
  if (!session) {
    const url = new URL('/admin/auth', request.url);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/admin/:path*'] };

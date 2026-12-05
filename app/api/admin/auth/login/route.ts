import { timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, createAdminSessionToken } from '@/lib/admin-session';
import { isDatabaseConfigured, query } from '@/lib/db';
import { isResendConfigured, sendAdminLoginCode } from '@/lib/email';
import { generateLoginCode, hashToken } from '@/lib/password';

const CODE_TTL_MS = 1000 * 60 * 10;

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a), bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function POST(request: NextRequest) {
  const configuredEmail = process.env.ADMIN_EMAIL, configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredEmail || !configuredPassword || !process.env.ADMIN_SESSION_SECRET) {
    return NextResponse.json({ error: 'Admin login is not configured yet — see docs/BACKEND_SETUP.md.' }, { status: 503 });
  }
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
  const email = String(body?.email ?? '').trim().toLowerCase(), password = String(body?.password ?? '');
  if (!safeEqual(email, configuredEmail.toLowerCase()) || !safeEqual(password, configuredPassword)) {
    return NextResponse.json({ error: 'Incorrect email or password.' }, { status: 401 });
  }

  // Email security-code second factor, when a database and Resend are both wired up.
  if (isDatabaseConfigured() && isResendConfigured()) {
    try {
      const code = generateLoginCode();
      const codeHash = await hashToken(code);
      await query('delete from admin_login_codes where email=$1', [email]);
      await query('insert into admin_login_codes (email, code_hash, expires_at) values ($1,$2,$3)', [email, codeHash, new Date(Date.now() + CODE_TTL_MS).toISOString()]);
      await sendAdminLoginCode(email, code);
      return NextResponse.json({ requiresCode: true });
    } catch (error) {
      console.error('Failed to send admin login code', error);
      // Fall through to direct sign-in rather than locking the admin out over an email/DB hiccup.
    }
  }

  const token = await createAdminSessionToken(email);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: SESSION_MAX_AGE_SECONDS });
  return response;
}

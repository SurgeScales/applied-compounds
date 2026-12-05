import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, createAdminSessionToken } from '@/lib/admin-session';
import { query } from '@/lib/db';
import { hashToken } from '@/lib/password';

const MAX_ATTEMPTS = 5;

export async function POST(request: NextRequest) {
  const configuredEmail = process.env.ADMIN_EMAIL;
  if (!configuredEmail || !process.env.ADMIN_SESSION_SECRET) {
    return NextResponse.json({ error: 'Admin login is not configured yet — see docs/BACKEND_SETUP.md.' }, { status: 503 });
  }
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
  const email = String(body?.email ?? '').trim().toLowerCase(), code = String(body?.code ?? '').trim();
  if (email !== configuredEmail.toLowerCase()) return NextResponse.json({ error: 'Incorrect code.' }, { status: 401 });

  const [row] = await query<{ id: string; code_hash: string; expires_at: string; attempts: number }>(
    'select id, code_hash, expires_at, attempts from admin_login_codes where email=$1 order by created_at desc limit 1',
    [email],
  );
  if (!row || new Date(row.expires_at).getTime() < Date.now()) return NextResponse.json({ error: 'That code has expired. Sign in again to request a new one.' }, { status: 401 });
  if (row.attempts >= MAX_ATTEMPTS) return NextResponse.json({ error: 'Too many attempts. Sign in again to request a new code.' }, { status: 401 });

  const codeHash = await hashToken(code);
  if (codeHash !== row.code_hash) {
    await query('update admin_login_codes set attempts = attempts + 1 where id=$1', [row.id]);
    return NextResponse.json({ error: 'Incorrect code.' }, { status: 401 });
  }

  await query('delete from admin_login_codes where email=$1', [email]);
  const token = await createAdminSessionToken(email);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: SESSION_MAX_AGE_SECONDS });
  return response;
}

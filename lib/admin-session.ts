/** Portable (Edge + Node) HMAC-signed admin session token. No cookie/JWT library required. */
export const ADMIN_SESSION_COOKIE = 'ac_admin_session';
const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7;
export const SESSION_MAX_AGE_SECONDS = SESSION_MAX_AGE_MS / 1000;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let str = '';
  for (const b of bytes) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const str = atob(padded);
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) bytes[i] = str.charCodeAt(i);
  return bytes;
}
async function hmacKey(secret: string) {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function createAdminSessionToken(email: string): Promise<string> {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error('ADMIN_SESSION_SECRET is not configured — see docs/BACKEND_SETUP.md.');
  const payloadBytes = encoder.encode(JSON.stringify({ email, iat: Date.now() }));
  const key = await hmacKey(secret);
  const sigBytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, payloadBytes));
  return `${toBase64Url(payloadBytes)}.${toBase64Url(sigBytes)}`;
}

export async function verifyAdminSessionToken(token: string | null | undefined): Promise<{ email: string } | null> {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || !token) return null;
  const [payloadPart, sigPart] = token.split('.');
  if (!payloadPart || !sigPart) return null;
  try {
    const payloadBytes = fromBase64Url(payloadPart);
    const sigBytes = fromBase64Url(sigPart);
    const key = await hmacKey(secret);
    const valid = await crypto.subtle.verify('HMAC', key, sigBytes as BufferSource, payloadBytes as BufferSource);
    if (!valid) return null;
    const payload = JSON.parse(decoder.decode(payloadBytes)) as { email: string; iat: number };
    if (Date.now() - payload.iat > SESSION_MAX_AGE_MS) return null;
    return { email: payload.email };
  } catch {
    return null;
  }
}

/** Reads the session cookie out of a raw `Cookie` header value. */
export function readSessionCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === ADMIN_SESSION_COOKIE) return rest.join('=');
  }
  return null;
}

/** Defense-in-depth check for API route handlers, independent of the middleware gate. */
export async function requireAdminSession(request: Request): Promise<{ email: string } | null> {
  const token = readSessionCookie(request.headers.get('cookie'));
  return verifyAdminSessionToken(token);
}

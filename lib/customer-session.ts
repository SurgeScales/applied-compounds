/** Portable (Edge + Node) HMAC-signed customer session token — same approach as lib/admin-session.ts. */
export const CUSTOMER_SESSION_COOKIE = 'ac_customer_session';
const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 30;
export const CUSTOMER_SESSION_MAX_AGE_SECONDS = SESSION_MAX_AGE_MS / 1000;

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

function secretOrThrow(): string {
  const secret = process.env.CUSTOMER_SESSION_SECRET;
  if (!secret) throw new Error('CUSTOMER_SESSION_SECRET is not configured — see docs/BACKEND_SETUP.md.');
  return secret;
}

export async function createCustomerSessionToken(customerId: string, email: string): Promise<string> {
  const payloadBytes = encoder.encode(JSON.stringify({ customerId, email, iat: Date.now() }));
  const key = await hmacKey(secretOrThrow());
  const sigBytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, payloadBytes));
  return `${toBase64Url(payloadBytes)}.${toBase64Url(sigBytes)}`;
}

export async function verifyCustomerSessionToken(token: string | null | undefined): Promise<{ customerId: string; email: string } | null> {
  if (!token || !process.env.CUSTOMER_SESSION_SECRET) return null;
  const [payloadPart, sigPart] = token.split('.');
  if (!payloadPart || !sigPart) return null;
  try {
    const payloadBytes = fromBase64Url(payloadPart);
    const sigBytes = fromBase64Url(sigPart);
    const key = await hmacKey(secretOrThrow());
    const valid = await crypto.subtle.verify('HMAC', key, sigBytes as BufferSource, payloadBytes as BufferSource);
    if (!valid) return null;
    const payload = JSON.parse(decoder.decode(payloadBytes)) as { customerId: string; email: string; iat: number };
    if (Date.now() - payload.iat > SESSION_MAX_AGE_MS) return null;
    return { customerId: payload.customerId, email: payload.email };
  } catch {
    return null;
  }
}

export function readCookie(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return null;
}

export async function requireCustomerSession(request: Request): Promise<{ customerId: string; email: string } | null> {
  const token = readCookie(request.headers.get('cookie'), CUSTOMER_SESSION_COOKIE);
  return verifyCustomerSessionToken(token);
}

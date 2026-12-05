import { query } from '../db';
import { hashPassword, verifyPassword, generateRawToken, hashToken } from '../password';
import { sendVerificationEmail, sendPasswordResetEmail, isResendConfigured } from '../email';
import { brand } from '@/config/brand';

export type CustomerRecord = { id: string; email: string; name: string; email_verified: boolean };

const VERIFY_TOKEN_TTL_MS = 1000 * 60 * 60 * 24; // 24h
const RESET_TOKEN_TTL_MS = 1000 * 60 * 60; // 1h

function siteUrl(): string {
  return process.env.SITE_URL || `https://${brand.domain}`;
}

export async function registerCustomer(input: { name: string; email: string; password: string }): Promise<CustomerRecord> {
  const email = input.email.trim().toLowerCase();
  const existing = await query<{ id: string; password_hash: string | null }>('select id, password_hash from customers where email=$1', [email]);
  if (existing[0]?.password_hash) throw new Error('An account with this email already exists.');

  const passwordHash = await hashPassword(input.password);
  const [customer] = await query<CustomerRecord>(
    `insert into customers (email, name, password_hash, email_verified) values ($1,$2,$3,false)
     on conflict (email) do update set name=excluded.name, password_hash=excluded.password_hash
     returning id, email, name, email_verified`,
    [email, input.name.trim(), passwordHash],
  );

  if (isResendConfigured()) {
    try {
      const rawToken = generateRawToken();
      const tokenHash = await hashToken(rawToken);
      await query('insert into email_verification_tokens (customer_id, token_hash, expires_at) values ($1,$2,$3)', [customer.id, tokenHash, new Date(Date.now() + VERIFY_TOKEN_TTL_MS).toISOString()]);
      await sendVerificationEmail(email, `${siteUrl()}/verify-email?token=${rawToken}`);
    } catch (error) {
      console.error('Failed to send verification email for', email, error);
    }
  }

  return customer;
}

export async function loginCustomer(email: string, password: string): Promise<CustomerRecord> {
  const [customer] = await query<CustomerRecord & { password_hash: string | null }>(
    'select id, email, name, email_verified, password_hash from customers where email=$1',
    [email.trim().toLowerCase()],
  );
  if (!customer?.password_hash || !(await verifyPassword(password, customer.password_hash))) {
    throw new Error('Incorrect email or password.');
  }
  return { id: customer.id, email: customer.email, name: customer.name, email_verified: customer.email_verified };
}

/** Always resolves without revealing whether the email has an account. */
export async function requestPasswordReset(email: string): Promise<void> {
  if (!isResendConfigured()) return;
  const [customer] = await query<{ id: string; email: string }>('select id, email from customers where email=$1 and password_hash is not null', [email.trim().toLowerCase()]);
  if (!customer) return;
  try {
    const rawToken = generateRawToken();
    const tokenHash = await hashToken(rawToken);
    await query('insert into password_reset_tokens (customer_id, token_hash, expires_at) values ($1,$2,$3)', [customer.id, tokenHash, new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString()]);
    await sendPasswordResetEmail(customer.email, `${siteUrl()}/reset-password?token=${rawToken}`);
  } catch (error) {
    console.error('Failed to send password reset email for', email, error);
  }
}

export async function resetPassword(rawToken: string, newPassword: string): Promise<void> {
  const tokenHash = await hashToken(rawToken);
  const [row] = await query<{ id: string; customer_id: string; expires_at: string; used_at: string | null }>(
    'select id, customer_id, expires_at, used_at from password_reset_tokens where token_hash=$1',
    [tokenHash],
  );
  if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) throw new Error('This reset link is invalid or has expired.');
  const passwordHash = await hashPassword(newPassword);
  await query('update customers set password_hash=$1 where id=$2', [passwordHash, row.customer_id]);
  await query('update password_reset_tokens set used_at=now() where id=$1', [row.id]);
}

export async function verifyEmailToken(rawToken: string): Promise<void> {
  const tokenHash = await hashToken(rawToken);
  const [row] = await query<{ id: string; customer_id: string; expires_at: string }>(
    'select id, customer_id, expires_at from email_verification_tokens where token_hash=$1',
    [tokenHash],
  );
  if (!row || new Date(row.expires_at).getTime() < Date.now()) throw new Error('This verification link is invalid or has expired.');
  await query('update customers set email_verified=true where id=$1', [row.customer_id]);
  await query('delete from email_verification_tokens where id=$1', [row.id]);
}

export async function getCustomerById(id: string): Promise<CustomerRecord | null> {
  const [customer] = await query<CustomerRecord>('select id, email, name, email_verified from customers where id=$1', [id]);
  return customer ?? null;
}

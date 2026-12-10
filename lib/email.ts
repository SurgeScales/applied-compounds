/**
 * Transactional email via the Resend API (https://resend.com). Requires RESEND_API_KEY and
 * RESEND_FROM_EMAIL (a verified sending address/domain in your Resend account).
 * See docs/BACKEND_SETUP.md for the full setup walkthrough.
 */
import { brand } from '@/config/brand';
import { isPeerPayment, peerPaymentDetails, type PaymentMethod } from './payment-methods';
import type { PaymentSettings } from './payment-settings';

const RESEND_API_URL = 'https://api.resend.com/emails';

export function isResendConfigured(): boolean {
  return !!(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL);
}

async function sendEmail(params: { to: string; subject: string; html: string }): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY, from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) throw new Error('RESEND_API_KEY and RESEND_FROM_EMAIL must be set — see docs/BACKEND_SETUP.md.');
  const res = await fetch(RESEND_API_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: params.to, subject: params.subject, html: params.html }),
  });
  if (!res.ok) throw new Error(`Resend API error (${res.status}): ${await res.text()}`);
}

function layout(title: string, bodyHtml: string): string {
  return `<div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;color:#1a1a1a">
    <p style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#5eb4a7;margin:0 0 12px">${brand.name}</p>
    <h1 style="font-size:20px;margin:0 0 16px">${title}</h1>
    ${bodyHtml}
    <p style="font-size:12px;color:#888;margin-top:32px">${brand.notice}</p>
  </div>`;
}

export async function sendVerificationEmail(to: string, verifyUrl: string): Promise<void> {
  await sendEmail({
    to,
    subject: `Verify your email — ${brand.name}`,
    html: layout('Confirm your email address', `
      <p>Click below to verify your email and finish setting up your account.</p>
      <p><a href="${verifyUrl}" style="display:inline-block;background:#1a1a1a;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none">Verify email</a></p>
      <p style="font-size:13px;color:#555">If the button doesn't work, copy this link: ${verifyUrl}</p>
    `),
  });
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  await sendEmail({
    to,
    subject: `Reset your password — ${brand.name}`,
    html: layout('Reset your password', `
      <p>We received a request to reset your password. This link expires in 1 hour.</p>
      <p><a href="${resetUrl}" style="display:inline-block;background:#1a1a1a;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none">Reset password</a></p>
      <p style="font-size:13px;color:#555">If you didn't request this, you can safely ignore this email.</p>
    `),
  });
}

export async function sendAdminLoginCode(to: string, code: string): Promise<void> {
  await sendEmail({
    to,
    subject: `Your admin sign-in code: ${code}`,
    html: layout('Admin sign-in security code', `
      <p>Enter this code to finish signing in to the ${brand.name} admin workspace. It expires in 10 minutes.</p>
      <p style="font-size:32px;font-weight:700;letter-spacing:.1em;margin:20px 0">${code}</p>
      <p style="font-size:13px;color:#555">If you didn't request this, someone may have your admin password — consider rotating it.</p>
    `),
  });
}

export async function sendOrderConfirmationEmail(to: string, params: { orderNumber: string; totalCents: number; paymentLink: string | null; paymentMethod?: PaymentMethod; paymentSettings?: PaymentSettings }): Promise<void> {
  const total = (params.totalCents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  const peer = isPeerPayment(params.paymentMethod) ? peerPaymentDetails(params.paymentMethod, params.paymentSettings) : null;
  const row = (label: string, value: string) => `<tr><td style="padding:6px 16px 6px 0;color:#555">${escapeHtml(label)}</td><td style="padding:6px 0"><strong>${escapeHtml(value)}</strong></td></tr>`;
  const payment = peer
    ? `<p><strong>To complete your order, send your payment by ${peer.name}:</strong></p>
      <table style="border-collapse:collapse;margin:12px 0;font-size:15px">
        ${peer.recipient.map(([label, value]) => row(label, value)).join('')}
        ${row('Amount', total)}
        ${row(peer.noteLabel, params.orderNumber)}
      </table>
      <p>Please include your order number <strong>${params.orderNumber}</strong> in the ${escapeHtml(peer.noteWhere)} so we can match your payment. We'll confirm by email once it arrives (usually within an hour during business hours), and your order ships after payment clears.</p>`
    : params.paymentLink
      ? `<p>Your invoice with secure ACH payment instructions is ready:</p><p><a href="${params.paymentLink}" style="display:inline-block;background:#1a1a1a;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none">View invoice & pay</a></p>`
      : `<p>Your invoice is being prepared and will follow separately.</p>`;
  await sendEmail({
    to,
    subject: peer ? `Order ${params.orderNumber} — ${peer.name} payment instructions` : `Order confirmed — ${params.orderNumber}`,
    html: layout('Thanks for your order', `
      <p>We've received order <strong>${params.orderNumber}</strong> for ${total}.</p>
      ${payment}
    `),
  });
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

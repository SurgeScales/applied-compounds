import { brand } from '@/config/brand';

/** Customer-facing Zelle and Venmo details. Editable in Admin → Settings; config/brand.ts holds the fallback defaults. */
export type PaymentSettings = {
  zelle: { enabled: boolean; recipient: string; recipientName: string };
  venmo: { enabled: boolean; handle: string; displayName: string };
};

export const defaultPaymentSettings: PaymentSettings = {
  zelle: { enabled: true, recipient: brand.zelle.recipient, recipientName: brand.zelle.recipientName },
  venmo: { enabled: true, handle: brand.venmo.handle, displayName: brand.venmo.displayName },
};

const text = (value: unknown, fallback: string, max = 120) => (typeof value === 'string' ? value.trim().slice(0, max) : fallback);
const flag = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback);
const venmoHandle = (value: string) => (value && !value.startsWith('@') ? '@' + value : value);

/** Fills anything missing or malformed from the defaults, so callers always get a complete object. */
export function normalizePaymentSettings(input: unknown): PaymentSettings {
  const raw = (input && typeof input === 'object' ? input : {}) as Record<string, any>;
  const z = raw.zelle ?? {}, v = raw.venmo ?? {}, d = defaultPaymentSettings;
  return {
    zelle: { enabled: flag(z.enabled, d.zelle.enabled), recipient: text(z.recipient, d.zelle.recipient), recipientName: text(z.recipientName, d.zelle.recipientName) },
    venmo: { enabled: flag(v.enabled, d.venmo.enabled), handle: venmoHandle(text(v.handle, d.venmo.handle, 31)), displayName: text(v.displayName, d.venmo.displayName) },
  };
}

/** Returns a customer-safe error message, or null when the settings can be saved. */
export function validatePaymentSettings(settings: PaymentSettings): string | null {
  const { zelle, venmo } = settings;
  if (zelle.enabled) {
    const digits = zelle.recipient.replace(/[\s().+-]/g, '');
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(zelle.recipient);
    const isPhone = /^1?\d{10}$/.test(digits);
    if (!isEmail && !isPhone) return 'Enter the Zelle email address or 10-digit U.S. mobile number.';
    if (!zelle.recipientName) return 'Enter the name customers will see for your Zelle account.';
  }
  if (venmo.enabled) {
    if (!/^@[A-Za-z0-9_-]{5,30}$/.test(venmo.handle)) return 'Enter the Venmo username, e.g. @YourBusiness (5–30 letters, numbers, - or _).';
    if (!venmo.displayName) return 'Enter the name customers will see for your Venmo profile.';
  }
  return null;
}

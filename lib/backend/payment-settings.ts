import { isDatabaseConfigured, query } from '../db';
import { defaultPaymentSettings, normalizePaymentSettings, type PaymentSettings } from '../payment-settings';

const KEY = 'payment_methods';

/** Live payment settings from the database, or the config/brand.ts defaults when none are saved or the database is unavailable. */
export async function getPaymentSettings(): Promise<{ settings: PaymentSettings; source: 'database' | 'default' }> {
  if (!isDatabaseConfigured()) return { settings: defaultPaymentSettings, source: 'default' };
  try {
    const [row] = await query<{ value: unknown }>('select value from site_settings where key=$1', [KEY]);
    return row ? { settings: normalizePaymentSettings(row.value), source: 'database' } : { settings: defaultPaymentSettings, source: 'default' };
  } catch (error) {
    // Most likely the site_settings table has not been migrated yet; fall back rather than break checkout.
    console.error('Unable to read payment settings; using defaults.', error);
    return { settings: defaultPaymentSettings, source: 'default' };
  }
}

export async function savePaymentSettings(settings: PaymentSettings): Promise<void> {
  await query(
    `insert into site_settings (key, value, updated_at) values ($1, $2, now()) on conflict (key) do update set value=excluded.value, updated_at=now()`,
    [KEY, JSON.stringify(settings)],
  );
}

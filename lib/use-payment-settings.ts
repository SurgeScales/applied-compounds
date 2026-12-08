'use client';
import { useEffect, useState } from 'react';
import { useStore } from './store';
import { normalizePaymentSettings, type PaymentSettings } from './payment-settings';

/**
 * Payment details customers should see: the live settings saved in Admin → Settings when the database is connected,
 * otherwise the browser-preview settings saved by the demo admin, otherwise the config/brand.ts defaults.
 */
export function usePaymentSettings(): PaymentSettings {
  const { data } = useStore();
  const [live, setLive] = useState<PaymentSettings | null>(null);
  useEffect(() => {
    let active = true;
    fetch('/api/payment-settings')
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (active && d?.source === 'database') setLive(normalizePaymentSettings(d.settings)); })
      .catch(() => {});
    return () => { active = false; };
  }, []);
  return live ?? normalizePaymentSettings(data.admin?.paymentSettings);
}

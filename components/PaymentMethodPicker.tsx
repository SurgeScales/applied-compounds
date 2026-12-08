'use client';
import { Check, Landmark, LockKeyhole, Smartphone, Zap, type LucideIcon } from 'lucide-react';
import type { PaymentMethod } from '@/lib/payment-methods';
import type { PaymentSettings } from '@/lib/payment-settings';

type Option = { value: PaymentMethod; title: string; tag: string; detail: string; icon: LucideIcon; steps: [string, string, string] };

const OPTIONS: Option[] = [
  { value: 'ach', title: 'ACH bank transfer', tag: 'Secure invoice', detail: 'Pay from your bank account through a QuickBooks invoice.', icon: Landmark,
    steps: ['Place your order', 'Open the QuickBooks invoice we email you', 'Pay by bank transfer. We ship once it clears'] },
  { value: 'zelle', title: 'Zelle', tag: 'From your bank app', detail: 'Send the total by Zelle with your order number in the memo.', icon: Zap,
    steps: ['Place your order', 'Send the total by Zelle with your order number in the memo', 'We confirm by email and ship once it clears'] },
  { value: 'venmo', title: 'Venmo', tag: 'From the Venmo app', detail: 'Send the total by Venmo with your order number in the note.', icon: Smartphone,
    steps: ['Place your order', 'Send the total by Venmo with your order number in the note', 'We confirm by email and ship once it clears'] },
];

/** Checkout payment choice. Native radios (visually hidden) keep keyboard and form behavior; the cards are their labels. */
export function PaymentMethodPicker({ value, onChange, settings }: { value: PaymentMethod; onChange: (method: PaymentMethod) => void; settings: PaymentSettings }) {
  const options = OPTIONS.filter(o => o.value === 'ach' || settings[o.value].enabled);
  const active = options.find(o => o.value === value) ?? options[0];
  return (
    <fieldset className="pay-picker">
      <legend className="pay-picker-legend">
        <span>Payment method</span>
        <small><LockKeyhole size={13} aria-hidden="true" /> Every payment is matched to your order number</small>
      </legend>
      <div className="pay-picker-grid" data-count={options.length}>
        {options.map(({ value: v, title, tag, detail, icon: Icon }) => (
          <label key={v} className="pay-card" data-selected={active.value === v || undefined}>
            <input className="pay-card-input" type="radio" name="paymentMethod" value={v} checked={active.value === v} onChange={() => onChange(v)} />
            <span className="pay-card-top">
              <span className="pay-card-icon"><Icon size={19} aria-hidden="true" /></span>
              <span className="pay-card-dot" aria-hidden="true"><Check size={12} strokeWidth={3} /></span>
            </span>
            <strong className="pay-card-title">{title}</strong>
            <span className="pay-card-tag">{tag}</span>
            <small className="pay-card-detail">{detail}</small>
          </label>
        ))}
      </div>
      <ol className="pay-steps" key={active.value} aria-label={`How paying by ${active.title} works`}>
        {active.steps.map((step, i) => (
          <li key={step}><span className="pay-step-index">0{i + 1}</span><span>{step}</span></li>
        ))}
      </ol>
    </fieldset>
  );
}

import { defaultPaymentSettings, type PaymentSettings } from './payment-settings';

export type PaymentMethod = 'ach' | 'zelle' | 'venmo';
/** Methods the customer pays themselves (no invoice): they send the total with the order number in the note. */
export type PeerPaymentMethod = Exclude<PaymentMethod, 'ach'>;
export const PAYMENT_METHODS: PaymentMethod[] = ['ach', 'zelle', 'venmo'];
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = { ach: 'ACH bank transfer', zelle: 'Zelle', venmo: 'Venmo' };
export const isPaymentMethod = (value: unknown): value is PaymentMethod => value === 'ach' || value === 'zelle' || value === 'venmo';
export const isPeerPayment = (value: unknown): value is PeerPaymentMethod => value === 'zelle' || value === 'venmo';

export type PeerPaymentDetails = { name: string; app: string; recipient: [label: string, value: string][]; noteLabel: string; noteWhere: string };
/** What the customer needs to send a Zelle or Venmo payment, shared by the confirmation page and email. */
export function peerPaymentDetails(method: PeerPaymentMethod, settings: PaymentSettings = defaultPaymentSettings): PeerPaymentDetails {
  return method === 'zelle'
    ? { name: 'Zelle', app: 'Zelle in your banking app', recipient: [['Send to', settings.zelle.recipient], ['Recipient name', settings.zelle.recipientName]], noteLabel: 'Memo / note', noteWhere: 'Zelle memo or note' }
    : { name: 'Venmo', app: 'the Venmo app', recipient: [['Send to', settings.venmo.handle], ['Profile name', settings.venmo.displayName]], noteLabel: 'Payment note', noteWhere: "Venmo payment note (\"What's this for?\")" };
}

/** Whether customers can currently choose this method at checkout. ACH is always offered. */
export const isMethodEnabled = (method: PaymentMethod, settings: PaymentSettings) => method === 'ach' || settings[method].enabled;

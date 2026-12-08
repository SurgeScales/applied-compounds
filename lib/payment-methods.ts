import { brand } from '@/config/brand';

export type PaymentMethod = 'ach' | 'zelle' | 'venmo';
/** Methods the customer pays themselves (no invoice): they send the total with the order number in the note. */
export type PeerPaymentMethod = Exclude<PaymentMethod, 'ach'>;
export const PAYMENT_METHODS: PaymentMethod[] = ['ach', 'zelle', 'venmo'];
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = { ach: 'ACH bank transfer', zelle: 'Zelle', venmo: 'Venmo' };
export const isPaymentMethod = (value: unknown): value is PaymentMethod => value === 'ach' || value === 'zelle' || value === 'venmo';
export const isPeerPayment = (value: unknown): value is PeerPaymentMethod => value === 'zelle' || value === 'venmo';

export type PeerPaymentDetails = { name: string; app: string; recipient: [label: string, value: string][]; noteLabel: string; noteWhere: string };
/** What the customer needs to send a Zelle or Venmo payment, shared by the confirmation page and email. */
export function peerPaymentDetails(method: PeerPaymentMethod): PeerPaymentDetails {
  return method === 'zelle'
    ? { name: 'Zelle', app: 'Zelle in your banking app', recipient: [['Send to', brand.zelle.recipient], ['Recipient name', brand.zelle.recipientName]], noteLabel: 'Memo / note', noteWhere: 'Zelle memo or note' }
    : { name: 'Venmo', app: 'the Venmo app', recipient: [['Send to', brand.venmo.handle], ['Profile name', brand.venmo.displayName]], noteLabel: 'Payment note', noteWhere: "Venmo payment note (\"What's this for?\")" };
}

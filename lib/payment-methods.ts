export type PaymentMethod = 'ach' | 'zelle';
export const PAYMENT_METHODS: PaymentMethod[] = ['ach', 'zelle'];
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = { ach: 'ACH bank transfer', zelle: 'Zelle' };
export const isPaymentMethod = (value: unknown): value is PaymentMethod => value === 'ach' || value === 'zelle';

export const brand = {
  name: 'Applied Compounds',
  domain: 'appliedcompounds.com',
  demo: true,
  currency: 'USD',
  storageKey: 'applied-compounds-demo-v1',
  notice: 'Research materials for qualified in-vitro laboratory use only.',
  intendedUse: 'For qualified in-vitro laboratory research only. Not for human or animal consumption.',
  // Placeholder contact details — swap in the real business info before launch.
  supportEmail: 'support@appliedcompounds.com',
  supportPhone: '(000) 000-0000',
  address: '1234 Example Street, Suite 100, City, ST 00000',
  hours: 'Monday–Friday, 9am–5pm ET',
  // Zelle checkout defaults (placeholders). Admin → Settings → Zelle & Venmo overrides these once the database is connected.
  zelle: {
    recipient: 'payments@appliedcompounds.com',
    recipientName: 'Applied Compounds',
  },
  // Venmo checkout defaults (placeholders). Also editable in Admin → Settings.
  venmo: {
    handle: '@AppliedCompounds',
    displayName: 'Applied Compounds',
  },
};

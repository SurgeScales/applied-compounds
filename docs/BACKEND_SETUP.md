# Backend setup (live orders, ACH via QuickBooks, real admin login)

This repo now runs as a standard Next.js app (not a static export), so it can have real API
routes. Nothing below is required for the site to build and run — every live-backend route
fails gracefully with a clear error until it's configured. This doc is the checklist to turn
it on for real.

## What's real vs. what's still demo

- **Real, once configured below:** storefront checkout → order creation → inventory
  decrement → QuickBooks invoice with an ACH-payable link; `/admin/live-orders` and
  `/admin/live-inventory`; `/admin/*` login (with an email security-code second factor once
  Resend is also configured); customer accounts at `/login`, `/register`,
  `/forgot-password` / `/reset-password`, and `/verify-email`; order-confirmation emails.
- **Still local-demo (unchanged, lower priority — see client email's "Phase 2" list):**
  the original `/admin/orders`, `/admin/inventory`, `/admin/customers`, `/admin/catalog-pricing`,
  `/admin/coa`, `/admin/newsletter`, `/admin/affiliates`, `/admin/settings` screens. They keep
  working exactly as before, now just behind the real admin login.

## 1. Provision Postgres

Any of these work (all are plain Postgres, no code changes needed):
- **Vercel Postgres** — Vercel dashboard → your project → Storage → Create Database → Postgres.
- **Neon** (neon.tech) — free tier is fine to start.
- **Supabase** — use the "connection string" from Project Settings → Database.

Copy the connection string into `DATABASE_URL` (locally in `.env.local`, and in Vercel →
Project Settings → Environment Variables for every environment you deploy).

## 2. Create the tables

```bash
npm run db:migrate
```

This runs `db/schema.sql` against `$DATABASE_URL`. Re-running it is safe (every statement is
`create table if not exists`).

## 3. Seed inventory from the live catalog

```bash
npm run db:seed
```

Copies every product/variant/price from the storefront catalog into `inventory_items`, so
`/admin/live-inventory` and real checkout start out matching what's actually listed for sale.
Safe to re-run later (it refreshes names/prices, never overwrites stock).

## 4. Turn on real admin login

Set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_SESSION_SECRET` (any long random string, e.g.
`openssl rand -hex 32`). Once all three are set, `/admin/*` requires signing in at
`/admin/auth` — in production, it fails *closed* (blocks access) if left unset; in local dev
it fails *open* (no gate) so you're not locked out while iterating.

## 5. Connect QuickBooks (for ACH invoicing)

1. Create an app at [developer.intuit.com](https://developer.intuit.com) → get a **Client ID**
   and **Client Secret**. Add `https://yourdomain.com/api/quickbooks/callback` as a redirect URI
   in the app's settings, and set it in `QB_REDIRECT_URI` too.
2. In the real QuickBooks Online company you'll invoice from, go to **Sales → Products and
   Services**, create (or pick) one item to bill every order line against — e.g. "Research
   materials" — and put its Id in `QB_DEFAULT_ITEM_ID`. (The compound, size, and quantity are
   written into each invoice line's description, so this doesn't need one item per SKU.)
3. Enable **QuickBooks Payments** on that company and turn on **bank transfer (ACH)** —
   that's what actually makes the emailed invoice's "Pay now" link offer ACH. This is an
   account-level setting in QuickBooks itself; nothing in this codebase controls it.
4. Set `QB_ENVIRONMENT=sandbox` to test against Intuit's sandbox company first, then
   `production` when you're ready to invoice real customers.
5. As a signed-in admin, visit `/api/quickbooks/connect` — it redirects to QuickBooks' consent
   screen; approving it stores the connection in `quickbooks_connection`.
6. Back in the Intuit developer dashboard, add a webhook for the **Invoice** entity pointing at
   `https://yourdomain.com/api/quickbooks/webhook`, and copy its **Verifier Token** into
   `QB_WEBHOOK_VERIFIER_TOKEN`. This marks an order `paid` automatically once QuickBooks reports
   the invoice balance hit zero, so it shows up in `/admin/live-orders` as already confirmed —
   but fulfillment still waits on the admin clicking **Approve** (see "Approving orders" below),
   the same as every other payment method.

## 6. Turn on customer accounts

Set `CUSTOMER_SESSION_SECRET` (any long random string, e.g. `openssl rand -hex 32`). With a
database connected, `/register` and `/login` create real accounts (passwords hashed with
scrypt, never stored in plain text). Until this is set, or if `DATABASE_URL` isn't configured,
the account pages fall back to the local demo account automatically — nothing breaks either
way.

## 7. Turn on Resend (email verification, password resets, admin security codes, order emails)

1. Create a free account at [resend.com](https://resend.com) (3,000 emails/month free).
2. Verify a sending domain (Resend → Domains), or use their shared test domain while developing.
3. Create an API key (Resend → API Keys) and set `RESEND_API_KEY`.
4. Set `RESEND_FROM_EMAIL` to a verified address on that domain, e.g. `orders@yourdomain.com`.
5. Set `SITE_URL` to your real site origin (e.g. `https://appliedcompounds.com`) — it's used to
   build the links inside verification/reset emails. Defaults to `https://<brand domain>` if unset.

Once both `RESEND_API_KEY` and `RESEND_FROM_EMAIL` are set:
- Registering sends a verification email; requesting `/forgot-password` sends a reset link.
- **Admin login automatically gains a second factor**: after the correct email/password, a
  6-digit code is emailed and must be entered before a session is issued (10-minute expiry, 5
  attempts). If Resend isn't configured, admin login stays single-factor as before — it never
  locks you out over a missing email setup.
- Every order placed through the live checkout gets a confirmation email with its QuickBooks
  payment link once available.

If Resend isn't configured, all of the above degrade gracefully: registration/login still work,
password-reset requests always return a generic success (without ever sending anything), and
admin login just skips the code step.

## Known simplifications (next steps, not blockers)

- Every invoice line bills against one QuickBooks item (#2 above) rather than a per-SKU item
  catalog in QuickBooks. Fine for bookkeeping by order; if per-product revenue reporting inside
  QuickBooks itself matters later, that's the next upgrade (auto-create/match a QBO Item per
  catalog product).
- Shipping is still the same flat-rate placeholder the storefront already used ($9.95, free at
  $150+) — "communicated before payment" per the client's proposed Shipping & Payment copy.
  Live carrier rates are a separate integration.
- The original nine `/admin/*` screens (orders, inventory, customers, catalog pricing, COA,
  newsletter, affiliates, settings, new-sale) are unchanged and still run on local demo data —
  only `/admin/live-orders` and `/admin/live-inventory` are real. Wiring the originals to the
  same database is the natural next step once you've used the live ones for a while and are
  happy with the schema; ask for that as a follow-up rather than assuming it's done.
- There's no "your order shipped" notification yet — order confirmation is sent at checkout, and
  QuickBooks emails the invoice itself, but a later shipped/delivered email isn't built.
- The storefront's own cart/checkout still has a local-only fallback (`lib/store.tsx`'s
  `order()`) for when the database isn't configured at all — real accounts and real checkout are
  independent of each other; a customer can have a real account and still complete a local-demo
  checkout if the database briefly isn't reachable.

## Zelle and Venmo payments

Customers can choose **Zelle** or **Venmo** at checkout instead of ACH. These orders skip QuickBooks: they are saved
with status `awaiting_payment`, and the confirmation page and email show where to send the money, the exact amount,
and the order number to put in the Zelle memo or Venmo payment note.

1. Set the real details in **Admin → Settings → Zelle & Venmo**: the Zelle email or U.S. mobile number, the Venmo
   @username, and the names customers will see. You can also turn either method off there. Once the database is
   connected, saving there updates checkout for every customer (stored in the `site_settings` table). Before that,
   it only saves a preview in your own browser.
   `config/brand.ts` holds the fallback defaults customers see until something is saved; they are placeholders.
2. Existing databases: re-run `npm run db:migrate`. It adds the `payment_method` column and the `site_settings`
   table; it is safe to run again.
3. Payment emails go out through Resend once `RESEND_API_KEY` and `RESEND_FROM_EMAIL` are set (see the email section above). Until then customers
   still see the payment details on the confirmation page.
4. When a payment arrives, find the order by the number in the memo or note in **Admin → Orders** — see "Approving
   orders" below.

## Approving orders

Every order, whatever the payment method, shows up in **Admin → Orders** and waits on one action: click **Approve**
once you've personally confirmed the payment is actually in hand — your bank app for Zelle or Venmo, or the
QuickBooks invoice (orders paid through QuickBooks are already labeled "Paid (confirmed by QuickBooks)" so you know
before you click). There's no separate "mark as paid" step; Approve means both at once. An order that hasn't been
approved yet can still be cancelled.

Approving is the hand-off point to ShipStation — `lib/shipstation.ts` is where that call will go once ShipStation is
connected; for now it's a deliberate no-op, so approved orders just wait for you to mark them **Shipped** by hand.

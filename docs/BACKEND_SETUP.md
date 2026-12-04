# Backend setup (live orders, ACH via QuickBooks, real admin login)

This repo now runs as a standard Next.js app (not a static export), so it can have real API
routes. Nothing below is required for the site to build and run — every live-backend route
fails gracefully with a clear error until it's configured. This doc is the checklist to turn
it on for real.

## What's real vs. what's still demo

- **Real, once configured below:** storefront checkout → order creation → inventory
  decrement → QuickBooks invoice with an ACH-payable link; `/admin/live-orders` and
  `/admin/live-inventory`; `/admin/*` login.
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
   `QB_WEBHOOK_VERIFIER_TOKEN`. This is what marks an order `paid` automatically once QuickBooks
   reports the invoice balance hit zero — i.e. "confirmed payments automatically trigger
   fulfillment," per the client email.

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
- There's no customer-facing order-status email yet — QuickBooks emails the invoice itself, but
  a "your order shipped" notification isn't built.

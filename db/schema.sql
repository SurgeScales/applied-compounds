-- Applied Compounds — live backend schema (Postgres).
-- Run once against a provisioned database: psql "$DATABASE_URL" -f db/schema.sql
-- Works with Vercel Postgres, Neon, or Supabase (all standard Postgres).

create extension if not exists pgcrypto;

create table if not exists inventory_items (
  product_id text not null,
  variant_size text not null,
  product_name text not null,
  price_cents integer not null check (price_cents > 0),
  stock integer not null default 0 check (stock >= 0),
  min_stock integer not null default 5,
  updated_at timestamptz not null default now(),
  primary key (product_id, variant_size)
);

create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  password_hash text,
  email_verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists email_verification_tokens (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists password_reset_tokens (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

-- Short-lived email codes required to complete an admin sign-in (second factor).
create table if not exists admin_login_codes (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  created_at timestamptz not null default now()
);

alter table customers add column if not exists password_hash text;
alter table customers add column if not exists email_verified boolean not null default false;

create table if not exists addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  name text not null,
  line1 text not null,
  city text not null,
  region text not null,
  postal_code text not null,
  country text not null default 'US',
  created_at timestamptz not null default now()
);

-- status: ACH orders: awaiting_invoice -> invoiced -> (paid, set automatically once QuickBooks confirms) -> approved -> fulfilled
-- Zelle/Venmo orders: awaiting_payment -> approved -> fulfilled (either can be cancelled before approved)
-- 'approved' is set only by the admin clicking Approve in /admin/live-orders, once they've personally checked the payment
-- arrived — the same single action for every payment method. It's the hand-off point to ShipStation (lib/shipstation.ts).
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid not null references customers(id),
  address_id uuid references addresses(id),
  subtotal_cents integer not null,
  shipping_cents integer not null default 0,
  total_cents integer not null,
  status text not null default 'awaiting_invoice',
  payment_method text not null default 'ach' check (payment_method in ('ach','zelle','venmo')),
  quickbooks_invoice_id text,
  quickbooks_invoice_doc_number text,
  quickbooks_payment_link text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Databases created before Zelle/Venmo checkout existed get the new column here (safe to re-run).
alter table orders add column if not exists payment_method text not null default 'ach' check (payment_method in ('ach','zelle','venmo'));

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id text not null,
  variant_size text not null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price_cents integer not null
);

create table if not exists inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id text not null,
  variant_size text not null,
  direction text not null check (direction in ('in','out')),
  quantity integer not null,
  reason text not null,
  order_number text,
  created_at timestamptz not null default now()
);

create table if not exists coa_documents (
  id uuid primary key default gen_random_uuid(),
  product_id text not null,
  product_name text not null,
  lot_number text not null,
  coa_number text not null,
  purity text,
  analysis_date date,
  lab text,
  is_current boolean not null default true,
  file_url text not null,
  created_at timestamptz not null default now()
);

-- Single-row table: one connected QuickBooks company at a time.
create table if not exists quickbooks_connection (
  id integer primary key default 1,
  realm_id text,
  access_token text,
  refresh_token text,
  access_token_expires_at timestamptz,
  refresh_token_expires_at timestamptz,
  environment text not null default 'sandbox',
  updated_at timestamptz not null default now(),
  constraint quickbooks_connection_single_row check (id = 1)
);

create index if not exists orders_status_idx on orders(status);
create index if not exists orders_created_at_idx on orders(created_at desc);
create index if not exists inventory_movements_created_at_idx on inventory_movements(created_at desc);
create index if not exists coa_documents_product_idx on coa_documents(product_id);
create index if not exists email_verification_tokens_customer_idx on email_verification_tokens(customer_id);
create index if not exists password_reset_tokens_customer_idx on password_reset_tokens(customer_id);
create index if not exists admin_login_codes_email_idx on admin_login_codes(email);

-- Small admin-editable site settings (e.g. key 'payment_methods' holds the Zelle and Venmo details customers pay to).
create table if not exists site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

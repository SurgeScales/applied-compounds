/**
 * QuickBooks Online integration: OAuth2 connection + invoice creation for ACH collection.
 * Requires a QuickBooks Developer app (QB_CLIENT_ID / QB_CLIENT_SECRET) and, for ACH
 * collection to actually work, QuickBooks Payments enabled with bank-transfer accepted
 * on the connected company. See docs/BACKEND_SETUP.md for the full setup walkthrough.
 */
import { query } from './db';

type QuickBooksConnection = {
  realm_id: string;
  access_token: string;
  refresh_token: string;
  access_token_expires_at: string;
  refresh_token_expires_at: string;
  environment: 'sandbox' | 'production';
};

const AUTH_URL = 'https://appcenter.intuit.com/connect/oauth2';
const TOKEN_URL = 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer';
const SCOPE = 'com.intuit.quickbooks.accounting';

export function isQuickBooksAppConfigured(): boolean {
  return !!(process.env.QB_CLIENT_ID && process.env.QB_CLIENT_SECRET && process.env.QB_REDIRECT_URI);
}

function requireAppCredentials() {
  const clientId = process.env.QB_CLIENT_ID, clientSecret = process.env.QB_CLIENT_SECRET, redirectUri = process.env.QB_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) throw new Error('QB_CLIENT_ID, QB_CLIENT_SECRET and QB_REDIRECT_URI must be set — see docs/BACKEND_SETUP.md.');
  return { clientId, clientSecret, redirectUri };
}

export function getAuthorizationUrl(state: string): string {
  const { clientId, redirectUri } = requireAppCredentials();
  const params = new URLSearchParams({ client_id: clientId, response_type: 'code', scope: SCOPE, redirect_uri: redirectUri, state });
  return `${AUTH_URL}?${params.toString()}`;
}

async function tokenRequest(body: URLSearchParams) {
  const { clientId, clientSecret } = requireAppCredentials();
  const basicAuth = btoa(`${clientId}:${clientSecret}`);
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { Authorization: `Basic ${basicAuth}`, 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: body.toString(),
  });
  if (!res.ok) throw new Error(`QuickBooks token request failed: ${res.status} ${await res.text()}`);
  return res.json() as Promise<{ access_token: string; refresh_token: string; expires_in: number; x_refresh_token_expires_in: number }>;
}

/** Exchanges an OAuth2 authorization code for tokens and stores the connection. Call from the OAuth callback route. */
export async function exchangeCodeForTokens(code: string, realmId: string): Promise<void> {
  const { redirectUri } = requireAppCredentials();
  const tokens = await tokenRequest(new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri }));
  await saveConnection(realmId, tokens);
}

async function saveConnection(realmId: string, tokens: { access_token: string; refresh_token: string; expires_in: number; x_refresh_token_expires_in: number }) {
  const environment = (process.env.QB_ENVIRONMENT === 'production' ? 'production' : 'sandbox');
  const accessExpires = new Date(Date.now() + tokens.expires_in * 1000).toISOString();
  const refreshExpires = new Date(Date.now() + tokens.x_refresh_token_expires_in * 1000).toISOString();
  await query(
    `insert into quickbooks_connection (id, realm_id, access_token, refresh_token, access_token_expires_at, refresh_token_expires_at, environment, updated_at)
     values (1, $1, $2, $3, $4, $5, $6, now())
     on conflict (id) do update set realm_id=$1, access_token=$2, refresh_token=$3, access_token_expires_at=$4, refresh_token_expires_at=$5, environment=$6, updated_at=now()`,
    [realmId, tokens.access_token, tokens.refresh_token, accessExpires, refreshExpires, environment],
  );
}

async function getConnection(): Promise<QuickBooksConnection | null> {
  const rows = await query<QuickBooksConnection>('select realm_id, access_token, refresh_token, access_token_expires_at, refresh_token_expires_at, environment from quickbooks_connection where id = 1');
  return rows[0] ?? null;
}

export async function isQuickBooksConnected(): Promise<boolean> {
  if (!isQuickBooksAppConfigured()) return false;
  try {
    return (await getConnection()) !== null;
  } catch {
    return false;
  }
}

/** Returns a valid access token, refreshing it first if it's expired or about to expire. */
async function getValidAccessToken(): Promise<{ accessToken: string; realmId: string; baseUrl: string }> {
  const connection = await getConnection();
  if (!connection) throw new Error('QuickBooks is not connected. An admin must connect it from /admin/settings first.');
  const baseUrl = connection.environment === 'production' ? 'https://quickbooks.api.intuit.com' : 'https://sandbox-quickbooks.api.intuit.com';
  const expiresInMs = new Date(connection.access_token_expires_at).getTime() - Date.now();
  if (expiresInMs > 60_000) return { accessToken: connection.access_token, realmId: connection.realm_id, baseUrl };
  const tokens = await tokenRequest(new URLSearchParams({ grant_type: 'refresh_token', refresh_token: connection.refresh_token }));
  await saveConnection(connection.realm_id, tokens);
  return { accessToken: tokens.access_token, realmId: connection.realm_id, baseUrl };
}

export type InvoiceLine = { description: string; quantity: number; unitPriceCents: number };
export type InvoiceResult = { invoiceId: string; docNumber: string; paymentLink: string | null };

/**
 * Creates and emails a QuickBooks invoice for an order. Every line is billed against a single
 * configured QB_DEFAULT_ITEM_ID (a "Research materials" service/product item in the QBO company) —
 * the compound, size and quantity are carried in each line's description rather than per-SKU QBO
 * items, which keeps setup to one manual step. See docs/BACKEND_SETUP.md.
 */
export async function createInvoiceForOrder(params: { customerEmail: string; customerName: string; orderNumber: string; lines: InvoiceLine[]; shippingCents: number }): Promise<InvoiceResult> {
  const defaultItemId = process.env.QB_DEFAULT_ITEM_ID;
  if (!defaultItemId) throw new Error('QB_DEFAULT_ITEM_ID is not configured — see docs/BACKEND_SETUP.md.');
  const { accessToken, realmId, baseUrl } = await getValidAccessToken();

  const customerRef = await findOrCreateCustomer(baseUrl, realmId, accessToken, params.customerEmail, params.customerName);

  const lines = params.lines.map(line => ({
    DetailType: 'SalesItemLineDetail',
    Amount: Math.round(line.quantity * line.unitPriceCents) / 100,
    Description: line.description,
    SalesItemLineDetail: { ItemRef: { value: defaultItemId }, Qty: line.quantity, UnitPrice: line.unitPriceCents / 100 },
  }));
  if (params.shippingCents > 0) {
    lines.push({ DetailType: 'SalesItemLineDetail', Amount: params.shippingCents / 100, Description: 'Shipping', SalesItemLineDetail: { ItemRef: { value: defaultItemId }, Qty: 1, UnitPrice: params.shippingCents / 100 } });
  }

  const invoice = await qboFetch(baseUrl, realmId, accessToken, '/v3/company/' + realmId + '/invoice', 'POST', {
    CustomerRef: { value: customerRef },
    DocNumber: params.orderNumber,
    BillEmail: { Address: params.customerEmail },
    Line: lines,
  });
  const invoiceId = String(invoice.Invoice.Id);

  let paymentLink: string | null = null;
  try {
    const sent = await qboFetch(baseUrl, realmId, accessToken, `/v3/company/${realmId}/invoice/${invoiceId}/send?sendTo=${encodeURIComponent(params.customerEmail)}`, 'POST');
    paymentLink = sent.Invoice?.InvoiceLink ?? null;
  } catch {
    // Invoice was created even if the send step failed; the admin can resend it from QuickBooks directly.
  }

  return { invoiceId, docNumber: params.orderNumber, paymentLink };
}

/** Returns the invoice's remaining balance in cents, used by the payment webhook to detect a paid-in-full invoice. */
export async function getInvoiceBalanceCents(invoiceId: string): Promise<number> {
  const { accessToken, realmId, baseUrl } = await getValidAccessToken();
  const result = await qboFetch(baseUrl, realmId, accessToken, `/v3/company/${realmId}/invoice/${invoiceId}`, 'GET');
  return Math.round((result.Invoice?.Balance ?? 0) * 100);
}

async function findOrCreateCustomer(baseUrl: string, realmId: string, accessToken: string, email: string, name: string): Promise<string> {
  const escapedEmail = email.replace(/'/g, "\\'");
  const found = await qboFetch(baseUrl, realmId, accessToken, `/v3/company/${realmId}/query?query=${encodeURIComponent(`select Id from Customer where PrimaryEmailAddr = '${escapedEmail}'`)}`, 'GET');
  const existing = found.QueryResponse?.Customer?.[0]?.Id;
  if (existing) return String(existing);
  const created = await qboFetch(baseUrl, realmId, accessToken, `/v3/company/${realmId}/customer`, 'POST', { DisplayName: `${name} <${email}>`, PrimaryEmailAddr: { Address: email } });
  return String(created.Customer.Id);
}

async function qboFetch(baseUrl: string, realmId: string, accessToken: string, path: string, method: 'GET' | 'POST', body?: unknown) {
  const res = await fetch(baseUrl.replace(/\/$/, '') + path, {
    method,
    headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`QuickBooks API error (${res.status}): ${await res.text()}`);
  return res.json();
}

/** Verifies an incoming QuickBooks webhook's HMAC-SHA256 signature. */
export async function verifyWebhookSignature(rawBody: string, signatureHeader: string | null): Promise<boolean> {
  const verifierToken = process.env.QB_WEBHOOK_VERIFIER_TOKEN;
  if (!verifierToken || !signatureHeader) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(verifierToken), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody)));
  let binary = '';
  for (const b of sig) binary += String.fromCharCode(b);
  return btoa(binary) === signatureHeader;
}

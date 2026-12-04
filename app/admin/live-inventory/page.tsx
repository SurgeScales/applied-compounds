'use client';
import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';

type Item = { product_id: string; variant_size: string; product_name: string; price_cents: number; stock: number; min_stock: number };

const money = (cents: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);

export default function LiveInventoryPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [configured, setConfigured] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    fetch('/api/admin/live-inventory').then(async r => { setAuthRequired(r.status === 401); return r.json(); }).then(d => { setItems(d.items ?? []); setConfigured(d.configured !== false); }).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const adjust = async (item: Item, delta: number) => {
    await fetch('/api/admin/live-inventory', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: item.product_id, variantSize: item.variant_size, stock: Math.max(0, item.stock + delta) }) });
    load();
  };

  return (
    <AdminShell title="Live inventory" subtitle="Real stock levels, backed by the production database">
      {authRequired && <div className="admin-demo-notice">Admin login isn't configured yet (ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_SESSION_SECRET) — see docs/BACKEND_SETUP.md. Until it is, this page can't authenticate even in development.</div>}
      {!authRequired && !configured && <div className="admin-demo-notice">The live database isn't connected yet (DATABASE_URL is unset), and it hasn't been seeded — see docs/BACKEND_SETUP.md. This page will populate once that's done.</div>}
      {loading ? <p>Loading…</p> : !items.length ? <p>No live inventory rows yet. Run the seed script after provisioning the database.</p> : (
        <div className="panel" style={{ padding: 0 }}>
          {items.map(item => (
            <div key={`${item.product_id}|${item.variant_size}`} className="row between" style={{ padding: '10px 16px', borderBottom: '1px solid var(--line)' }}>
              <span>{item.product_name} · {item.variant_size}</span>
              <span className="muted">{money(item.price_cents)}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button className="icon-button" onClick={() => adjust(item, -1)} aria-label={`Decrease ${item.product_name} ${item.variant_size} stock`}>−</button>
                <strong>{item.stock}</strong>
                <button className="icon-button" onClick={() => adjust(item, 1)} aria-label={`Increase ${item.product_name} ${item.variant_size} stock`}>+</button>
              </span>
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  );
}

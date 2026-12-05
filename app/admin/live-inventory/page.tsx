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
    <AdminShell title="Stock levels" subtitle="How much of each material you actually have, right now" live>
      {authRequired && <div className="admin-demo-notice">Sign-in isn't fully set up yet, so this page can't check who you are. Ask whoever built your site to finish the admin login setup (see docs/BACKEND_SETUP.md).</div>}
      {!authRequired && !configured && <div className="admin-demo-notice">Your website isn't connected to its stock database yet, so there's nothing to show here. Ask whoever built your site to finish that connection (see docs/BACKEND_SETUP.md) — your products will appear automatically once it's done.</div>}
      {loading ? <p>Loading…</p> : !items.length ? <p>Nothing here yet — once your store is connected, every product and size will show up automatically.</p> : (
        <div className="panel" style={{ padding: 0 }}>
          <div className="row between" style={{ padding: '10px 16px', borderBottom: '1px solid var(--line)', fontSize: 11, color: 'var(--muted)' }}>
            <span>Material</span><span>Price</span><span>In stock — use − / + to adjust</span>
          </div>
          {items.map(item => (
            <div key={`${item.product_id}|${item.variant_size}`} className="row between" style={{ padding: '10px 16px', borderBottom: '1px solid var(--line)' }}>
              <span>{item.product_name} · {item.variant_size}</span>
              <span className="muted">{money(item.price_cents)}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button className="icon-button" onClick={() => adjust(item, -1)} aria-label={`Decrease ${item.product_name} ${item.variant_size} stock`}>−</button>
                <strong>{item.stock}</strong>
                <button className="icon-button" onClick={() => adjust(item, 1)} aria-label={`Increase ${item.product_name} ${item.variant_size} stock`}>+</button>
                {item.stock <= item.min_stock && <span style={{ color: '#b9793a', fontSize: 11 }}>Running low</span>}
              </span>
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  );
}

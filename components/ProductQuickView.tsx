'use client';
import { useState } from 'react';
import { Plus, Package } from 'lucide-react';
import { Product, firstAvailable, formatMoney as money } from '@/lib/catalog';
import { stockOf, tierPercent } from '@/lib/commerce';
import { useStore } from '@/lib/store';
import { Modal, Quantity } from './Shared';

/** A self-contained purchase view for materials added in this browser session.
    They have no dedicated page yet — that appears after "Export catalog changes" and a rebuild — so this
    quick view keeps them fully shoppable (size, quantity, add to cart) without needing a real route. */
export function ProductQuickView({ product: p, onClose }: { product: Product; onClose: () => void }) {
  const store = useStore();
  const [size, setSize] = useState(firstAvailable(p).size);
  const [qty, setQty] = useState(1);
  const v = p.variants.find(v => v.size === size)!;
  const stock = stockOf(p.id, size, store.data.stock);
  const percent = tierPercent(qty);
  const total = Math.round(v.price * qty * (1 - percent / 100));
  return <Modal title={p.name} onClose={onClose}>
    <div className="modal-body">
      <img src={p.image} alt={p.imageSize ? `${p.name} ${p.imageSize} packaging concept` : 'Representative Applied Compounds reference material packaging'} width="900" height="900" style={{ width: '100%', borderRadius: 12, marginBottom: 16 }} />
      <p className="eyebrow">{p.category} / REFERENCE MATERIAL</p>
      <p>{p.description}</p>
      <p className="muted" style={{ fontSize: 11, marginTop: 8 }}>Preview only. This material's own page goes live after "Export catalog changes" and a rebuild — add it to your cart here in the meantime.</p>
      <div className="size-label" style={{ marginTop: 20 }}><strong>Vial size</strong></div>
      <div className="variant-grid" role="group" aria-label="Vial size">
        {p.variants.map(option => {
          const n = stockOf(p.id, option.size, store.data.stock);
          return <button key={option.size} className={n ? 'variant-available' : 'variant-unavailable'} aria-pressed={size === option.size} onClick={() => { setSize(option.size); setQty(1); }}>
            <span>{option.size}</span><small><i />{n ? 'In stock' : 'Out of stock'}</small>
          </button>;
        })}
      </div>
      <div className="purchase-total" style={{ marginTop: 16 }}>
        <Quantity value={qty} onChange={setQty} max={stock || 99} label={`${p.name} quantity`} />
        <div><span className="micro">SELECTION TOTAL</span><strong>{money(total)}</strong></div>
      </div>
      <button className="button add-cart full" disabled={!stock || qty > stock} onClick={() => { store.add([{ id: p.id, size, quantity: qty }]); onClose(); }}>
        {stock ? 'Add to cart' : 'Unavailable in this size'}{stock ? <Plus size={20} /> : <Package size={20} />}
      </button>
    </div>
  </Modal>;
}

'use client';

import { RefObject, useEffect, useState } from 'react';
import { ArrowUpRight, Plus } from 'lucide-react';
import { formatMoney } from '@/lib/catalog';

/** Keep the chosen presentation available while reading the product details. */
export function StickyPurchase({ anchor, name, size, quantity, total, available, onAdd }: {
  anchor: RefObject<HTMLButtonElement | null>;
  name: string;
  size: string;
  quantity: number;
  total: number;
  available: boolean;
  onAdd: () => void;
}) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!anchor.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(!entry.isIntersecting && entry.boundingClientRect.bottom < 0);
    });
    observer.observe(anchor.current);
    return () => observer.disconnect();
  }, [anchor]);

  return (
    <aside className="sticky-purchase" data-visible={visible || undefined} inert={!visible} aria-label="Your selected material">
      <a href="#product-selection" className="sticky-material" aria-label="Review size and quantity">
        <strong>{name}</strong>
        <span>{size} · {quantity} {quantity === 1 ? 'vial' : 'vials'} <ArrowUpRight size={11} /></span>
      </a>
      <div className="sticky-price">
        <strong>{formatMoney(total)}</strong>
        <span>{available ? 'Selection total' : 'Out of stock'}</span>
      </div>
      <button className="button" aria-label={available ? `Add selected ${quantity} ${name} ${size} to cart` : `${name} ${size} is sold out`} disabled={!available} onClick={onAdd}>
        {available ? 'Add to cart' : 'Sold out'}<Plus size={17} />
      </button>
    </aside>
  );
}

import { query } from '../db';

export type InventoryRow = {
  product_id: string;
  variant_size: string;
  product_name: string;
  price_cents: number;
  stock: number;
  min_stock: number;
  updated_at: string;
};

export async function listInventory(): Promise<InventoryRow[]> {
  return query<InventoryRow>('select * from inventory_items order by product_name, variant_size');
}

export async function adjustInventoryStock(productId: string, variantSize: string, nextStock: number, reason: string): Promise<InventoryRow> {
  const [current] = await query<InventoryRow>('select * from inventory_items where product_id=$1 and variant_size=$2', [productId, variantSize]);
  if (!current) throw new Error('Unknown inventory item.');
  const delta = nextStock - current.stock;
  if (delta !== 0) {
    await query('update inventory_items set stock=$1, updated_at=now() where product_id=$2 and variant_size=$3', [nextStock, productId, variantSize]);
    await query(
      'insert into inventory_movements (product_id, variant_size, direction, quantity, reason) values ($1,$2,$3,$4,$5)',
      [productId, variantSize, delta > 0 ? 'in' : 'out', Math.abs(delta), reason],
    );
  }
  return { ...current, stock: nextStock };
}

export async function setInventoryPrice(productId: string, variantSize: string, priceCents: number): Promise<void> {
  const updated = await query('update inventory_items set price_cents=$1, updated_at=now() where product_id=$2 and variant_size=$3 returning product_id', [priceCents, productId, variantSize]);
  if (!updated.length) throw new Error('Unknown inventory item.');
}

export async function listInventoryMovements(limit = 100) {
  return query('select * from inventory_movements order by created_at desc limit $1', [limit]);
}

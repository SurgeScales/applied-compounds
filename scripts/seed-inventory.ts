/**
 * Seeds (or re-syncs) inventory_items from the live storefront catalog, so the real checkout and
 * admin live-inventory page start out matching what's actually listed for sale. Safe to re-run:
 * it upserts by (product_id, variant_size) and never lowers stock below what's already recorded,
 * so re-running after real orders have shipped won't undo stock decrements.
 *
 * Usage: npm run db:seed   (after `npm run db:migrate` and setting DATABASE_URL)
 */
import { products } from '../lib/catalog';
import { getPool } from '../lib/db';

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is not set. Set it, then run: npm run db:seed');
    process.exit(1);
  }
  const pool = getPool();
  let inserted = 0, updated = 0;
  for (const product of products) {
    for (const variant of product.variants) {
      const existing = await pool.query('select 1 from inventory_items where product_id=$1 and variant_size=$2', [product.id, variant.size]);
      if (existing.rows.length) {
        await pool.query('update inventory_items set product_name=$3, price_cents=$4, updated_at=now() where product_id=$1 and variant_size=$2', [product.id, variant.size, product.name, variant.price]);
        updated++;
      } else {
        await pool.query('insert into inventory_items (product_id, variant_size, product_name, price_cents, stock, min_stock) values ($1,$2,$3,$4,$5,5)', [product.id, variant.size, product.name, variant.price, variant.stock]);
        inserted++;
      }
    }
  }
  console.log(`Seeded inventory: ${inserted} new rows, ${updated} already present (prices refreshed from the catalog).`);
  await pool.end();
}

main().catch(error => {
  console.error('Seed failed:', error);
  process.exit(1);
});

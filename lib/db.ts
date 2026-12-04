import { Pool, type QueryResultRow } from 'pg';

let pool: Pool | null = null;

/** Throws a clear, catchable error until DATABASE_URL is provisioned — see docs/BACKEND_SETUP.md. */
export function getPool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not configured. Provision a Postgres database and set DATABASE_URL — see docs/BACKEND_SETUP.md.');
  if (!pool) pool = new Pool({ connectionString: url, ssl: /sslmode=require/.test(url) ? { rejectUnauthorized: false } : undefined });
  return pool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []): Promise<T[]> {
  const { rows } = await getPool().query<T>(text, params);
  return rows;
}

export async function withTransaction<T>(fn: (run: typeof query) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const run = async <R extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) => (await client.query<R>(text, params)).rows as R[];
    const result = await fn(run as typeof query);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export function isDatabaseConfigured(): boolean {
  return !!process.env.DATABASE_URL;
}

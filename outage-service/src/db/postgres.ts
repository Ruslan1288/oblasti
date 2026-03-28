import { Pool } from 'pg';

let pool: Pool;

export function getPool(databaseURL: string): Pool {
  if (!pool) {
    pool = new Pool({ connectionString: databaseURL, max: 10 });
    pool.on('error', (err) => {
      console.error('Unexpected postgres error', err);
    });
  }
  return pool;
}

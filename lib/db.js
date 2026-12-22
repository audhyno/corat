import pg from 'pg';

let pool;
// Menjalankan fn(q) dalam satu transaksi. q(sql, nilai) mengembalikan baris.
export async function transaksi(fn) {
  pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 10000 });
  const k = await pool.connect();
  let rusak;
  try {
    await k.query('begin');
    const hasil = await fn(async (sql, nilai) => (await k.query(sql, nilai)).rows);
    await k.query('commit');
    return hasil;
  } catch (e) {
    await k.query('rollback').catch(x => { rusak = x; });
    throw e;
  } finally { k.release(rusak); }
}
export const tutup = () => pool?.end();

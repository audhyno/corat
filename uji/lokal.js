// Postgres di memori untuk uji dan server lokal.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { pasangSoket } from '../lib/soket.js';

const skema = fs.readFileSync(new URL('../lib/skema.sql', import.meta.url), 'utf8');
export async function buatGudang() {
  const db = await PGlite.create(); await db.exec(skema);
  return { db, transaksi: fn => db.transaction(t => fn(async (s, n) => (await t.query(s, n)).rows)), dengar: fn => { db.listen('corat', p => Promise.resolve(fn(JSON.parse(p))).catch(console.error)); return null; } };
}
const jenis = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' }, akar = path.join(import.meta.dirname, '../public');
export function buatServer(gudang, port = 0, pilihan = {}) {
  const s = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x').pathname, f = path.join(akar, u === '/' || /^\/[a-zA-Z]{4}$/.test(u) ? 'index.html' : path.normalize(u));
    if (!f.startsWith(akar) || !fs.existsSync(f)) { r.statusCode = 404; return r.end('Tidak ada'); }
    r.setHeader('Content-Type', (jenis[path.extname(f)] || 'application/octet-stream') + ';charset=utf-8'); r.end(fs.readFileSync(f));
  });
  const wss = pasangSoket(s, { ...gudang, ...pilihan });
  return new Promise(ok => s.listen(port, '127.0.0.1', () => ok({ port: s.address().port, tutup: () => { wss.clients.forEach(c => c.terminate()); wss.close(); s.close(); s.closeAllConnections(); } })));
}

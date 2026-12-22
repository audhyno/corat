// Kolam koneksi harus pulih sendiri setelah server dibekukan Vercel dan sambungan lamanya mati tanpa kabar.
import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';

// Postgres tiruan: menjawab secukupnya, dan bisa berhenti menjawab tanpa menutup sambungan.
const soket = new Set(); let beku = new Set(), jumlah = 0, bekukanSaat = null;
const pesan = (t, isi = Buffer.alloc(0)) => { const b = Buffer.alloc(5 + isi.length); b.write(t); b.writeInt32BE(4 + isi.length, 1); isi.copy(b, 5); return b; };
const siap = pesan('Z', Buffer.from('I')), selesai = pesan('C', Buffer.from('OK\0'));
const server = net.createServer(s => {
  let sisa = Buffer.alloc(0), awal = true; soket.add(s); jumlah++; s.on('close', () => soket.delete(s)); s.on('error', () => {});
  s.on('data', d => {
    sisa = Buffer.concat([sisa, d]);
    for (;;) {
      const geser = awal ? 0 : 1; if (sisa.length < 4 + geser) return; const n = sisa.readInt32BE(geser) + geser; if (sisa.length < n) return;
      const t = awal ? '' : String.fromCharCode(sisa[0]), isi = sisa.subarray(0, n).toString(); sisa = sisa.subarray(n);
      if (bekukanSaat && isi.includes(bekukanSaat)) beku.add(s);
      if (beku.has(s)) continue;
      if (awal) { awal = false; s.write(Buffer.concat([pesan('R', Buffer.alloc(4)), siap])); }
      else if (t === 'Q') s.write(Buffer.concat([selesai, siap]));
      else if (t === 'S') s.write(Buffer.concat([pesan('1'), pesan('2'), pesan('n'), selesai, siap]));
    }
  });
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
process.env.DATABASE_URL = `postgres://u:p@127.0.0.1:${server.address().port}/d`;
const { transaksi, tutup } = await import('../lib/db.js');
test.after(async () => { soket.forEach(s => s.destroy()); server.close(); await tutup(); });
const kerja = () => transaksi(async q => { await q('select $1::int', [1]); return 'beres'; });
const dalam = async (ms, fn) => { const t = Date.now(), h = await fn(); assert.ok(Date.now() - t < ms, `terlalu lama: ${Date.now() - t} ms`); return h; };

test('sambungan menganggur yang mati diam-diam diganti', async () => {
  assert.equal(await kerja(), 'beres');
  soket.forEach(s => beku.add(s));
  assert.equal(await dalam(6000, kerja), 'beres');
});

test('transaksi yang menggantung mengembalikan slotnya', async () => {
  bekukanSaat = 'macet';
  const h = await dalam(12000, () => Promise.allSettled(Array.from({ length: 6 }, () => transaksi(q => q('select macet $1::int', [1])))));
  assert.ok(h.every(x => x.status === 'rejected')); bekukanSaat = null;
  assert.deepEqual(await dalam(6000, () => Promise.all([kerja(), kerja(), kerja(), kerja()])), ['beres', 'beres', 'beres', 'beres']);
});

test('sambungan menganggur yang diputus database tidak mematikan server', async () => {
  await kerja(); soket.forEach(s => s.destroy()); await new Promise(ok => setTimeout(ok, 100));
  assert.equal(await kerja(), 'beres');
});

test('galat dari permainan membatalkan transaksi tanpa membuang sambungan', async () => {
  await kerja(); const n = jumlah;
  await assert.rejects(transaksi(async () => { throw new Error('ditolak'); }), /ditolak/);
  assert.equal(await kerja(), 'beres'); assert.equal(jumlah, n);
});

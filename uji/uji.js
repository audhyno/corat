import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { berikut, buatRuang, cari, gabung, jarak, keluarkan, maju, mulai, pandangan, pilih, tebak } from '../lib/permainan.js';
import { KATA } from '../lib/kata.js';
import { buatGudang, buatServer } from './lokal.js';

const G = [{ a: 't', i: 0, w: 1, u: 1, p: [10, 10, 200, 200] }];
const isiRuang = n => { const r = buatRuang('ABCD'); for (let i = 0; i < n; i++) gabung(r, { id: 'p' + i, rahasia: 's' + i, nama: 'P' + i }); return r; };
const main = (n = 3, kata = 'kuda nil') => { const r = isiRuang(n); mulai(r, 'p0', 0); r.pilihan[0] = kata; pilih(r, 'p0', 0, 0); return r; };

test('satu permainan penuh: tiap pemain menggambar sekali per ronde, lalu tamat', () => {
  // Diulang banyak kali karena katanya acak; kata dua dan tiga huruf ikut dicoba.
  for (let n = 0; n < 200; n++) {
    const r = isiRuang(3), urut = []; r.atur.kata = ['es', 'ban', 'bom']; let t = 0; mulai(r, 'p0', t);
    while (r.fase !== 'akhir') { if (r.fase === 'pilih') urut.push(r.penggambar); t = berikut(r); assert.ok(maju(r, t), `macet di ${r.fase} dengan kata ${r.kata}`); assert.ok(urut.length < 20); }
    assert.deepEqual(urut, ['p0', 'p1', 'p2', 'p0', 'p1', 'p2']);
    assert.equal(r.hasil.length, 6); assert.equal(new Set(r.terpakai).size, 6);
  }
});

test('kata tidak bocor ke penebak; petunjuk bertahap; penebak benar boleh melihat', () => {
  const r = main(), lihat = id => pandangan(r, id, 0);
  assert.equal(lihat('p0').kata, 'kuda nil'); assert.equal(lihat('p1').pola, '____ ___');
  assert.ok(!JSON.stringify(lihat('p1')).includes('kuda')); assert.ok(!JSON.stringify(lihat('p1')).includes('s0'));
  maju(r, 41e3); assert.equal(lihat('p1').pola.replace(/[_ ]/g, '').length, 1);
  maju(r, 61e3); assert.equal(lihat('p1').pola.replace(/[_ ]/g, '').length, 2);
  tebak(r, 'p1', 'Kuda-Nil!', 62e3); assert.equal(lihat('p1').kata, 'kuda nil'); assert.equal(lihat('p2').kata, '');
});

test('skor: lebih cepat lebih besar, penggambar ikut dapat, tebakan kedua diabaikan', () => {
  const r = main(4);
  assert.equal(tebak(r, 'p1', 'kuda nil', 1000).hasil, 'benar'); assert.equal(tebak(r, 'p2', 'kuda nil', 60e3).hasil, 'benar');
  assert.ok(cari(r, 'p1').skor > cari(r, 'p2').skor); assert.equal(cari(r, 'p0').skor, 50);
  assert.equal(tebak(r, 'p1', 'kuda nil', 61e3).hasil, 'abai'); assert.equal(tebak(r, 'p0', 'kuda nil', 61e3).hasil, 'abai');
  assert.equal(tebak(r, 'p3', 'kuda nik', 61e3).hasil, 'hampir'); assert.equal(tebak(r, 'p3', 'sapi', 61e3).hasil, 'salah');
  assert.equal(tebak(r, 'p3', 'kuda nil', 81e3).hasil, 'abai');
  tebak(r, 'p3', 'kudanil', 70e3); assert.equal(r.fase, 'ungkap');
});

test('penggambar atau ketua yang putus tidak membuat permainan macet', () => {
  const r = main(); cari(r, 'p0').putus = 5000;
  maju(r, 16e3); assert.equal(r.fase, 'gambar'); maju(r, 17e3); assert.equal(r.fase, 'ungkap'); assert.equal(r.alasan, 'pergi');
  maju(r, 20e3); assert.equal(r.ketua, 'p1');
  maju(r, 30e3); assert.equal(r.penggambar, 'p1');
  keluarkan(r, 'p1', 31e3); assert.equal(r.fase, 'ungkap');
  maju(r, 60e3); assert.equal(r.fase, 'akhir'); // tinggal satu orang
});

test('nama kembar dibedakan, ruang penuh ditolak, daftar kata layak', () => {
  const r = isiRuang(1); gabung(r, { id: 'x', nama: 'p0' }); assert.equal(r.pemain[1].nama, 'p0 2');
  assert.throws(() => { for (let i = 0; i < 12; i++) gabung(r, { id: 'z' + i, nama: 'Z' + i }); }, /penuh/);
  assert.throws(() => mulai(isiRuang(1), 'p0', 0), /minimal 2/); assert.throws(() => mulai(isiRuang(2), 'p1', 0), /ketua/);
  assert.ok(KATA.length > 300); assert.ok(KATA.every(k => k.length <= 24)); assert.equal(jarak('kucing', 'kucin'), 1);
});

// ---------- Lewat WebSocket, dua server berbagi satu database ----------

async function klien(port, pilihan) {
  const s = new WebSocket(`ws://127.0.0.1:${port}`, pilihan), kotak = [], tunggu = [];
  s.on('message', d => { const m = JSON.parse(d); kotak.push(m); tunggu.slice().forEach(t => t()); });
  await new Promise(ok => s.on('open', ok));
  const c = { s, kotak, kirim: m => s.send(JSON.stringify(m)), tunggu: (cocok, ms = 4000) => new Promise((ok, no) => { const cek = () => { const m = kotak.find(cocok); if (m) { selesai(); ok(m); } }, selesai = () => { clearTimeout(j); tunggu.splice(tunggu.indexOf(cek), 1); }, j = setTimeout(() => { selesai(); no(new Error('tidak datang: ' + cocok + '\n' + JSON.stringify(kotak.slice(-3)).slice(0, 400))); }, ms); tunggu.push(cek); cek(); }) };
  return c;
}

test('dua instance: gabung, goresan, tebakan, sambung ulang, dan rahasia', async t => {
  const g = await buatGudang(), A = await buatServer(g);
  // Instance kedua memakai modul terpisah supaya punya identitas sendiri.
  const lain = await import('../lib/soket.js?kedua'), http = await import('node:http'), sB = http.createServer(), wB = lain.pasangSoket(sB, g);
  await new Promise(ok => sB.listen(0, '127.0.0.1', ok));
  t.after(async () => { A.tutup(); wB.clients.forEach(c => c.terminate()); wB.close(); sB.close(); await new Promise(ok => setTimeout(ok, 200)); await g.db.close(); });
  const a = await klien(A.port); a.kirim({ t: 'buat', nama: 'Ani', g: G });
  const sa = await a.tunggu(m => m.t === 'siap'), kode = sa.r.kode; assert.match(kode, /^[A-Z]{4}$/);
  const b = await klien(sB.address().port); b.kirim({ t: 'masuk', kode: kode.toLowerCase(), nama: 'Budi', g: G });
  const sb = await b.tunggu(m => m.t === 'siap'); assert.equal(Object.keys(sb.tokoh).length, 2);
  await a.tunggu(m => m.t === 'tokoh' && m.id === sb.id); await a.tunggu(m => m.t === 'r' && m.r.pemain.length === 2);

  b.kirim({ t: 'mulai' }); assert.match((await b.tunggu(m => m.t === 'galat')).pesan, /ketua/);
  a.kirim({ t: 'mulai' }); const pil = await a.tunggu(m => m.t === 'r' && m.r.fase === 'pilih');
  assert.equal((await b.tunggu(m => m.t === 'r' && m.r.fase === 'pilih')).r.pilihan.length, 0);
  a.kirim({ t: 'pilih', i: 1 }); await b.tunggu(m => m.t === 'r' && m.r.fase === 'gambar'); const kata = pil.r.pilihan[1];
  await a.tunggu(m => m.t === 'r' && m.r.fase === 'gambar');
  a.kirim({ t: 'g', op: G[0] }); a.kirim({ t: 'g', op: { a: 't', i: 1, w: 99, u: 0, p: [1, 1] } }); a.kirim({ t: 'g', op: { ...G[0], i: 2 } });
  b.kirim({ t: 'g', op: { ...G[0], i: 7 } }); // bukan penggambar
  await b.tunggu(m => m.t === 'gg' && m.ops.at(-1).i === 2);
  assert.ok(!b.kotak.some(m => JSON.stringify(m).includes(`"${kata}"`)));

  // Budi pindah sambungan di tengah giliran: goresan dan tempatnya kembali.
  const b2 = await klien(A.port); b2.kirim({ t: 'masuk', kode, id: sb.id, rahasia: sb.rahasia });
  const s2 = await b2.tunggu(m => m.t === 'siap'); assert.deepEqual(s2.ops.map(o => o.i), [0, 2]); assert.equal(s2.r.pemain.length, 2);
  b.s.close(); await new Promise(ok => setTimeout(ok, 250));
  b2.kirim({ t: 'tebak', teks: kata }); const u = await b2.tunggu(m => m.t === 'r' && m.r.fase === 'ungkap');
  assert.equal(u.r.kata, kata); assert.ok(u.r.pemain.every(p => !p.putus)); assert.ok(u.r.pemain.find(p => p.id === sb.id).skor > 0);

  // Waktu habis memajukan permainan sendiri, tanpa ada pemain yang menekan apa pun.
  const percepat = () => g.db.query("update ruang set data = jsonb_set(data, '{habis}', to_jsonb($1::bigint)) where kode = $2", [Date.now() + 100, kode]).then(() => g.db.query("select pg_notify('corat', $1)", [JSON.stringify({ t: 'r', k: kode, dari: 'uji' })]));
  for (const f of ['pilih', 'gambar', 'ungkap']) { b2.kotak.length = 0; await percepat(); await b2.tunggu(m => m.t === 'r' && m.r.fase === f); }

  const c = await klien(A.port); c.kirim({ t: 'masuk', kode, id: sa.id, rahasia: 'tebak-tebak' }); assert.ok((await c.tunggu(m => m.t === 'galat')).gagalMasuk);
  c.kirim({ t: 'masuk', kode: 'QQQQ', nama: 'X', g: G }); await c.tunggu(m => m.t === 'galat' && /tidak ada/.test(m.pesan));
  c.kirim({ t: 'masuk', kode, nama: 'Cici', g: G }); const sc = await c.tunggu(m => m.t === 'siap');
  a.kirim({ t: 'usir', id: sc.id }); await c.tunggu(m => m.t === 'keluar');
});

test('pemain yang hilang tanpa pamit dilepas, yang diam tapi masih ada dibiarkan', async t => {
  const g = await buatGudang(), A = await buatServer(g, 0, { detak: 150 }); t.after(async () => { A.tutup(); await new Promise(ok => setTimeout(ok, 200)); await g.db.close(); });
  const a = await klien(A.port); a.kirim({ t: 'buat', nama: 'Ani', g: G }); const kode = (await a.tunggu(m => m.t === 'siap')).r.kode;
  const b = await klien(A.port, { autoPong: false }); b.kirim({ t: 'masuk', kode, nama: 'Hilang', g: G }); const sb = await b.tunggu(m => m.t === 'siap');
  const r = await a.tunggu(m => m.t === 'r' && m.r.pemain.some(p => p.id === sb.id && p.putus)); assert.equal(r.r.pemain[0].putus, false);
  await new Promise(ok => setTimeout(ok, 700)); assert.equal(a.s.readyState, 1);
});

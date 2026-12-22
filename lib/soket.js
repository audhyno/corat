// Penghubung pemain. Tiap instance server memegang soketnya sendiri; Postgres menyimpan ruang dan
// meneruskan perubahan ke instance lain lewat LISTEN/NOTIFY.
import crypto from 'node:crypto';
import { WebSocketServer } from 'ws';
import { berikut, buatRuang, cari, gabung, keluarkan, maju, mulai, pandangan, pilih, Salah, tebak } from './permainan.js';

const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ', INSTANSI = crypto.randomUUID().slice(0, 8);
const id = n => crypto.randomBytes(n).toString('base64url');
const teks = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const bilangan = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

export function opSah(o) {
  if (o?.a === 'u' || o?.a === 'h') return { a: o.a };
  if (o?.a !== 't' || !bilangan(o.i, 0, 1e6) || !bilangan(o.w, 0, 12) || !bilangan(o.u, 0, 3) || !Array.isArray(o.p) || o.p.length < 2 || o.p.length > 400 || o.p.length % 2 || !o.p.every(v => bilangan(v, -50, 1050))) return null;
  return { a: 't', i: o.i, w: o.w, u: o.u, p: o.p };
}
export function tokohSah(g) {
  if (!Array.isArray(g) || !g.length || g.length > 400) return null;
  let n = 0; const h = g.map(o => { const s = opSah(o); n += s?.p?.length || 0; return s?.a === 't' ? s : null; });
  return h.every(Boolean) && n < 9000 ? h : null;
}

// `tahan` meminta Vercel menunggu sebuah janji selesai sebelum membekukan server. `jeda` memberi waktu
// sambungan database tertutup dulu setelah pemain terakhir pergi.
export function pasangSoket(server, { transaksi, dengar, tahan = () => {}, jeda = 0, detak = 4000 }) {
  const wss = new WebSocketServer({ server, maxPayload: 120000 });
  const ruang = new Map(); // kode -> { data, soket:Set, jam, antre:[], kuras }
  const kirim = (s, m) => { if (s.readyState === 1) s.send(typeof m === 'string' ? m : JSON.stringify(m)); };
  const siar = (l, m, kecuali) => { const s = JSON.stringify(m); l.soket.forEach(x => x !== kecuali && kirim(x, s)); };
  const kabari = (q, m) => q("select pg_notify('corat', $1)", [JSON.stringify({ ...m, dari: INSTANSI })]);

  function siarRuang(l) { const now = Date.now(); l.soket.forEach(s => kirim(s, { t: 'r', r: pandangan(l.data, s.pemain, now) })); jadwal(l); }
  function jadwal(l, jeda = 30) {
    clearTimeout(l.jam); l.jam = null; const b = l.data && berikut(l.data);
    if (b && l.soket.size) l.jam = setTimeout(async () => {
      l.jam = null; await ubah(l.data.kode, () => false).catch(lapor);
      if (!l.jam && ruang.get(l.data.kode) === l) jadwal(l, 500); // instance lain sudah lebih dulu, atau database sedang gagal
    }, Math.max(jeda, b - Date.now() + 15 + Math.random() * 40));
  }
  const lapor = e => { if (!(e instanceof Salah)) console.error(e); };
  function terap(kode, data) {
    const l = ruang.get(kode); if (!l) return;
    if (l.data && data.versi < l.data.versi) return; // balasan lama yang datang terlambat
    l.data = data;
    l.soket.forEach(s => { if (!cari(data, s.pemain)) { kirim(s, { t: 'keluar', pesan: 'Kamu dikeluarkan dari ruang ini.' }); s.close(4003); } });
    siarRuang(l);
  }

  // Mengubah ruang dalam satu transaksi. fn mengembalikan false bila tidak ada perubahan darinya;
  // perubahan karena waktu tetap disimpan.
  async function ubah(kode, fn) {
    const h = await transaksi(async q => {
      const [b] = await q('select data from ruang where kode = $1 for update', [kode]);
      if (!b) throw Object.assign(new Salah('Ruang ini tidak ada atau sudah ditutup. Periksa kodenya, atau buat ruang baru.'), { hilang: true });
      const r = b.data, waktu = maju(r, Date.now());
      const hasil = await fn(r, q);
      if (hasil === false && !waktu) return null;
      r.versi = (r.versi || 0) + 1;
      await q('update ruang set data = $2, diubah = now() where kode = $1', [kode, JSON.stringify(r)]);
      await kabari(q, { t: 'r', k: kode });
      return { r, hasil };
    });
    if (h) terap(kode, h.r);
    return h?.hasil;
  }
  const muat = kode => transaksi(async q => (await q('select data from ruang where kode = $1', [kode]))[0]?.data);

  const segar = dengar(async m => {
    if (m === 'ulang') { for (const [k, l] of ruang) { const d = await muat(k); if (d) { const [ops, tokoh] = await transaksi(async q => [await ambilOps(q, k, d.ke), await q('select pemain, gambar from tokoh where ruang = $1', [k])]); tokoh.forEach(t => siar(l, { t: 'tokoh', id: t.pemain, g: t.gambar })); terap(k, d); siar(l, { t: 'ulang', ke: d.ke, ops }); } } return; }
    const l = ruang.get(m.k); if (!l || m.dari === INSTANSI) return;
    if (m.t === 'r') { const d = await muat(m.k); if (d) terap(m.k, d); }
    if (m.t === 's') siar(l, m.m);
    if (m.t === 'tokoh') siar(l, { t: 'tokoh', id: m.id, g: await transaksi(async q => (await q('select gambar from tokoh where ruang = $1 and pemain = $2', [m.k, m.id]))[0]?.gambar) });
  }) || (() => {});

  const ambilOps = async (q, kode, ke) => (await q('select op from goresan where ruang = $1 and ke = $2 order by urut', [kode, ke])).map(o => o.op);

  // Goresan langsung diteruskan ke soket di instance ini, lalu disimpan dan diteruskan berkelompok.
  function gores(l, s, op) {
    const d = l.data; if (d.fase !== 'gambar' || d.penggambar !== s.pemain || (l.jumlah = l.ke === d.ke ? (l.jumlah || 0) + 1 : 1) > 6000) return;
    l.ke = d.ke; siar(l, { t: 'g', ke: d.ke, op }, s); l.antre.push([d.ke, op]);
    l.kuras ||= setTimeout(() => kuras(l), 160);
  }
  async function kuras(l) {
    const isi = l.antre.splice(0); l.kuras = null; if (!isi.length) return;
    const kelompok = []; let kini = [], n = 0;
    for (const [ke, op] of isi) { const u = JSON.stringify(op).length + 1; if (kini.length && (n + u > 6500 || kini.ke !== ke)) { kelompok.push(kini); kini = []; n = 0; } kini.ke = ke; kini.push(op); n += u; }
    kelompok.push(kini);
    l.urutan = (l.urutan || Promise.resolve()).then(() => transaksi(async q => {
      for (const g of kelompok) {
        await q('insert into goresan (ruang, ke, op) select $1, $2, value from jsonb_array_elements($3::jsonb) with ordinality order by ordinality', [l.data.kode, g.ke, JSON.stringify(g)]);
        await kabari(q, { t: 's', k: l.data.kode, m: { t: 'gg', ke: g.ke, ops: g } });
      }
    })).catch(lapor);
  }

  async function pesanSingkat(l, m) { siar(l, m); await transaksi(q => kabari(q, { t: 's', k: l.data.kode, m })); }

  async function masuk(s, m) {
    const g = tokohSah(m.g); let kode = teks(m.kode, 8).toUpperCase(), pemain, rahasia, r;
    if (m.t === 'buat') {
      const [b] = await transaksi(q => q(`insert into batas values ($1, 1, now() + interval '1 hour') on conflict (kunci) do update set jumlah = case when batas.habis < now() then 1 else batas.jumlah + 1 end, habis = case when batas.habis < now() then excluded.habis else batas.habis end returning jumlah`, ['buat:' + s.ip]));
      if (b.jumlah > 40) throw new Salah('Terlalu banyak ruang dibuat dari jaringan ini. Coba lagi satu jam lagi.');
      await transaksi(async q => {
        await q("delete from ruang where diubah < now() - interval '1 day'"); await q('delete from batas where habis < now()');
        do { kode = Array.from({ length: 4 }, () => HURUF[crypto.randomInt(HURUF.length)]).join(''); } while (!(await q('insert into ruang (kode, data) values ($1, $2) on conflict do nothing returning kode', [kode, JSON.stringify(buatRuang(kode))])).length);
      });
    }
    s.samb = id(9);
    const kembali = m.id && m.rahasia;
    await ubah(kode, async (x, q) => {
      let p = kembali && cari(x, String(m.id));
      if (p && p.rahasia !== m.rahasia) p = null;
      if (!p) {
        if (!g) throw new Salah(kembali ? 'Kamu sudah tidak ada di ruang ini. Masuk lagi, ya.' : 'Gambar tokohmu dulu.');
        const nama = teks(m.nama, 16); if (nama.length < 1) throw new Salah('Isi namamu dulu.');
        const baru = { id: id(6), rahasia: id(18), nama }; gabung(x, baru);
        p = cari(x, baru.id); await q('insert into tokoh values ($1, $2, $3)', [kode, p.id, JSON.stringify(g)]);
        await kabari(q, { t: 'tokoh', k: kode, id: p.id }); s.baru = true;
      }
      p.putus = null; p.samb = s.samb; pemain = p.id; rahasia = p.rahasia; r = x;
    });
    const { tokoh, ops } = await transaksi(async q => ({ tokoh: Object.fromEntries((await q('select pemain, gambar from tokoh where ruang = $1', [kode])).map(t => [t.pemain, t.gambar])), ops: await ambilOps(q, kode, r.ke) }));
    if (s.readyState !== 1) return putus(s, kode, pemain);
    let l = ruang.get(kode);
    if (!l) ruang.set(kode, l = { data: r, soket: new Set(), antre: [] });
    s.pemain = pemain; s.kode = kode; if (!l.data || (l.data.versi || 0) < r.versi) l.data = r;
    if (s.baru) siar(l, { t: 'tokoh', id: pemain, g });
    l.soket.add(s);
    kirim(s, { t: 'siap', id: pemain, rahasia, tokoh, ke: r.ke, ops, r: pandangan(l.data, pemain, Date.now()) }); jadwal(l);
  }

  async function putus(s, kode = s.kode, pemain = s.pemain) {
    const l = ruang.get(kode);
    if (l) { l.soket.delete(s); if (!l.soket.size) { clearTimeout(l.jam); if (l.antre.length) { clearTimeout(l.kuras); await kuras(l); } await l.urutan; if (!l.soket.size) ruang.delete(kode); } }
    if (pemain) await ubah(kode, r => { const p = cari(r, pemain); if (!p || p.samb !== s.samb) return false; p.putus = Date.now(); });
  }

  const aksi = {
    async mulai(s) { await ubah(s.kode, r => mulai(r, s.pemain, Date.now())); },
    async pilih(s, m) { await ubah(s.kode, r => pilih(r, s.pemain, Number(m.i), Date.now())); },
    async atur(s, m) {
      await ubah(s.kode, r => {
        if (r.ketua !== s.pemain || !['lobi', 'akhir'].includes(r.fase)) return false;
        if ([1, 2, 3, 4].includes(m.ronde)) r.atur.ronde = m.ronde;
        if ([60, 80, 120].includes(m.waktu)) r.atur.waktu = m.waktu;
        if (Array.isArray(m.kata)) r.atur.kata = [...new Set(m.kata.map(k => teks(k, 24).toLowerCase()).filter(k => /\p{L}{2}/u.test(k)))].slice(0, 100);
      });
    },
    async tebak(s, m) {
      const isi = teks(m.teks, 40); if (!isi) return; const l = ruang.get(s.kode);
      if (l.data.fase !== 'gambar') { if (['lobi', 'akhir', 'ungkap'].includes(l.data.fase)) await pesanSingkat(l, { t: 'kata', id: s.pemain, teks: isi }); return; }
      let h; await ubah(s.kode, r => { h = tebak(r, s.pemain, isi, Date.now()).hasil; return h === 'benar' ? undefined : false; });
      if (h === 'benar') await pesanSingkat(l, { t: 'benar', id: s.pemain });
      if (h === 'salah') await pesanSingkat(l, { t: 'kata', id: s.pemain, teks: isi });
      if (h === 'hampir') kirim(s, { t: 'hampir', teks: isi }); // hanya untuk penebaknya, supaya jawabannya tidak bocor
    },
    async lompat(s) { await pesanSingkat(ruang.get(s.kode), { t: 'lompat', id: s.pemain }); },
    async usir(s, m) { await ubah(s.kode, r => { if (r.ketua !== s.pemain || m.id === s.pemain || !cari(r, m.id)) return false; keluarkan(r, m.id, Date.now()); }); },
    async keluar(s) { await ubah(s.kode, r => { keluarkan(r, s.pemain, Date.now()); }); },
    async lihat(s, m) { if (!bilangan(m.ke, 1, 1e6)) return; kirim(s, { t: 'lembar', ke: m.ke, ops: await transaksi(q => ambilOps(q, s.kode, m.ke)) }); }
  };

  // Pemain yang hilang mendadak, misalnya sinyalnya putus, tidak dilaporkan Vercel. Jadi ditanya berkala.
  let detakLalu = Date.now();
  const jamDetak = setInterval(() => {
    const now = Date.now(), tersendat = now - detakLalu > detak * 2; detakLalu = now;
    wss.clients.forEach(s => { if (tersendat) s.hidup = now; if (now - s.hidup > detak * 2.5) s.terminate(); else s.ping(); });
  }, detak).unref();
  wss.on('close', () => clearInterval(jamDetak));

  wss.on('connection', (s, req) => {
    segar(); s.hidup = Date.now(); s.on('pong', () => { s.hidup = Date.now(); });
    s.ip = String(req.headers['x-real-ip'] || req.socket.remoteAddress || 'lokal'); s.jatah = 60; s.waktu = Date.now();
    let antrean = Promise.resolve();
    s.on('error', () => {});
    s.on('message', data => {
      const now = s.hidup = Date.now(); s.jatah = Math.min(60, s.jatah + (now - s.waktu) * .04); s.waktu = now;
      if (--s.jatah < 0) return;
      let m; try { m = JSON.parse(data); } catch { return; }
      if (m?.t === 'p') { segar(); return kirim(s, { t: 'p' }); }
      if (m?.t === 'g') { const l = ruang.get(s.kode), op = opSah(m.op); if (l && op) gores(l, s, op); return; }
      antrean = antrean.then(async () => {
        try {
          if (m?.t === 'buat' || m?.t === 'masuk') { if (!s.pemain) await masuk(s, m); }
          else if (s.pemain && ruang.has(s.kode) && Object.hasOwn(aksi, m?.t)) await aksi[m.t](s, m);
        } catch (e) { lapor(e); kirim(s, { t: 'galat', pesan: e instanceof Salah ? e.message : 'Server bermasalah. Coba lagi sebentar.', gagalMasuk: !s.pemain, sementara: !(e instanceof Salah), hilang: !!e.hilang }); }
      });
    });
    tahan(new Promise(beres => { s.on('close', () => { antrean = antrean.then(() => putus(s)).catch(lapor).then(async () => {
      if (jeda && !wss.clients.size) { await new Promise(ok => setTimeout(ok, jeda)); if (!wss.clients.size) console.log('Tidak ada pemain, server boleh tidur.'); }
    }).finally(beres); }); }));
  });
  return wss;
}

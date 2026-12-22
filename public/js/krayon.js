// Mesin krayon: goresan bertekstur serat kertas. Koordinat 0..1000 di lembar mana pun.
export const WARNA = ['#26242b', '#e5352b', '#f58220', '#ffc915', '#7ac143', '#1f8f4e', '#36b5e8', '#2450c4', '#7c3fb0', '#f06ba8', '#8a5030', '#f2b48c', '#ffffff'];
export const NAMA = ['Hitam', 'Merah', 'Jingga', 'Kuning', 'Hijau muda', 'Hijau', 'Biru muda', 'Biru', 'Ungu', 'Merah muda', 'Cokelat', 'Kulit', 'Penghapus'];
export const UKURAN = [10, 22, 46, 90], HAPUS = 12;

export function bibit(s) { s = s >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }

const S = 256, serat = (() => {
  const r = bibit(4242), n = new Float32Array(S * S);
  for (const [sel, kuat] of [[2, .5], [4, .34], [16, .16]]) {
    const m = S / sel, g = Float32Array.from({ length: m * m }, r);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const fx = x / sel, fy = y / sel, a = Math.floor(fx), b = Math.floor(fy), u = fx - a, v = fy - b, A = a % m, B = b % m, C = (a + 1) % m, D = (b + 1) % m;
      n[y * S + x] += kuat * ((g[B * m + A] * (1 - u) + g[B * m + C] * u) * (1 - v) + (g[D * m + A] * (1 - u) + g[D * m + C] * u) * v);
    }
  }
  return n;
})();
// Sela antar serat benar-benar kosong, supaya goresan yang dikirim sepotong-sepotong tidak menebal.
const pola = new Map(), pembantu = document.createElement('canvas').getContext('2d');
export function lilin(warna, tekan = 0) {
  const k = warna + tekan;
  if (!pola.has(k)) {
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), d = x.createImageData(S, S), v = parseInt(warna.slice(1), 16);
    for (let i = 0; i < S * S; i++) { const t = Math.min(1, Math.max(0, (serat[i] - .34 + tekan) / .1)); d.data[i * 4] = v >> 16; d.data[i * 4 + 1] = v >> 8 & 255; d.data[i * 4 + 2] = v & 255; d.data[i * 4 + 3] = 255 * t * t * (3 - 2 * t); }
    x.putImageData(d, 0, 0); pola.set(k, pembantu.createPattern(c, 'repeat'));
  }
  return pola.get(k);
}

// Menggambar bagian goresan mulai titik ke-`dari`. `geser` membuat garis bergoyang seperti animasi gambar tangan.
export function gores(c, o, dari = 0, geser = 0) {
  const p = o.p, n = p.length / 2, hapus = o.w === HAPUS, lebar = o.l || UKURAN[o.u];
  const G = geser ? i => [p[i * 2] + Math.sin(i * .9 + geser * 2.1 + o.i) * 3.4, p[i * 2 + 1] + Math.cos(i * .7 + geser * 3.7 + o.i * 2) * 3.4] : i => [p[i * 2], p[i * 2 + 1]];
  c.save(); c.lineCap = c.lineJoin = 'round'; if (hapus) c.globalCompositeOperation = 'destination-out';
  c.beginPath();
  if (n === 1) { const [x, y] = G(0); c.moveTo(x, y); c.lineTo(x + .1, y); }
  else {
    let i = Math.max(1, dari); const [ax, ay] = G(i - 1), [bx, by] = i > 1 ? G(i - 2) : [ax, ay];
    c.moveTo((ax + bx) / 2, (ay + by) / 2);
    for (; i < n; i++) { const [x0, y0] = G(i - 1), [x1, y1] = G(i); c.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2); }
    c.lineTo(...G(n - 1));
  }
  if (hapus) { c.strokeStyle = '#000'; c.lineWidth = lebar; c.stroke(); }
  else { const w = o.h || WARNA[o.w]; if (o.dasar) { c.globalAlpha = o.dasar; c.strokeStyle = w; c.lineWidth = lebar; c.stroke(); c.globalAlpha = 1; } c.strokeStyle = lilin(w, -.13); c.lineWidth = lebar * 1.16; c.stroke(); c.strokeStyle = lilin(w); c.lineWidth = lebar * .88; c.stroke(); }
  c.restore();
}

// Lembar gambar yang bisa diisi op dari jaringan maupun dari jari sendiri.
export class Lembar {
  constructor(kanvas) { this.k = kanvas; this.c = kanvas.getContext('2d'); this.garis = []; this.n = 0; new ResizeObserver(() => this.ukur()).observe(kanvas); this.ukur(); }
  ukur() { const w = Math.round(this.k.clientWidth * Math.min(devicePixelRatio || 1, 2)); if (w && w !== this.k.width) { this.k.width = this.k.height = w; this.semua(); } }
  semua(geser = 0) { const s = this.k.width / 1000; this.c.setTransform(1, 0, 0, 1, 0, 0); this.c.clearRect(0, 0, this.k.width, this.k.width); this.c.setTransform(s, 0, 0, s, 0, 0); this.garis.forEach(g => gores(this.c, g, 0, geser)); }
  op(o) {
    this.n++;
    if (o.a === 'h') { this.garis = []; return this.semua(); }
    if (o.a === 'u') { this.garis.pop(); return this.semua(); }
    const g = this.garis.at(-1);
    if (g && g.i === o.i) { const m = g.p.length / 2; g.p.push(...o.p); gores(this.c, g, m); } else { const b = { i: o.i, w: o.w, u: o.u, p: [...o.p] }; this.garis.push(b); gores(this.c, b); }
  }
  isi(ops) { this.diam(); this.garis = []; this.n = 0; this.semua(); ops.forEach(o => this.op(o)); }
  // Gambar selesai jadi hidup: tiga versi yang sedikit berbeda diputar bergantian.
  hidup() {
    this.diam(); if (!this.garis.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const v = [1, 2, 3].map(g => { this.semua(g); const x = document.createElement('canvas'); x.width = x.height = this.k.width; x.getContext('2d').drawImage(this.k, 0, 0); return x; }); let i = 0;
    this.jam = setInterval(() => { this.c.setTransform(1, 0, 0, 1, 0, 0); this.c.clearRect(0, 0, this.k.width, this.k.width); this.c.drawImage(v[i++ % 3], 0, 0, this.k.width, this.k.width); }, 150);
  }
  diam() { if (this.jam) { clearInterval(this.jam); this.jam = 0; this.semua(); } }
}

// Mengubah gerak jari menjadi op, dikirim berkelompok supaya hemat.
export function pasangPena(lembar, { boleh = () => true, alat, kirim = () => {}, usai = () => {} }) {
  const k = lembar.k; let g = null, tunda = [], jam = 0, id = 0;
  const titik = e => { const r = k.getBoundingClientRect(), f = v => Math.round(Math.min(1050, Math.max(-50, v * 1000))); return [f((e.clientX - r.left) / r.width), f((e.clientY - r.top) / r.height)]; };
  const kuras = () => { clearTimeout(jam); jam = 0; if (g && tunda.length) { kirim({ a: 't', i: g.i, w: g.w, u: g.u, p: tunda }); tunda = []; } };
  const tambah = p => { lembar.op({ a: 't', i: g.i, w: g.w, u: g.u, p }); tunda.push(...p); if (tunda.length > 300) kuras(); jam ||= setTimeout(kuras, 55); };
  k.addEventListener('pointerdown', e => { if (!boleh() || g || (e.pointerType === 'mouse' && e.button)) return; e.preventDefault(); document.activeElement?.blur?.(); k.setPointerCapture(e.pointerId); const a = alat(); id = Math.max(id, ...lembar.garis.map(x => x.i + 1), 0); g = { i: id++, w: a.w, u: a.u, pid: e.pointerId, akhir: titik(e) }; tambah([...g.akhir]); });
  k.addEventListener('pointermove', e => { if (!g || e.pointerId !== g.pid) return; const p = []; for (const x of e.getCoalescedEvents?.() || [e]) { const t = titik(x); if (Math.hypot(t[0] - g.akhir[0], t[1] - g.akhir[1]) >= 5) { p.push(...t); g.akhir = t; } } if (p.length) tambah(p); });
  const lepas = e => { if (g && e.pointerId === g.pid) { kuras(); g = null; usai(); } };
  k.addEventListener('pointerup', lepas); k.addEventListener('pointercancel', lepas);
  return { batal() { kuras(); g = null; }, aksi(a) { if (!boleh() || g || !lembar.garis.length) return; lembar.op({ a }); kirim({ a }); usai(); } };
}

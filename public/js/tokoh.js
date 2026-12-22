// Tokoh hidup: gambar pemain diberi kaki dan tangan, lalu berjalan, melompat, dan bicara.
import { gores, lilin, WARNA } from './krayon.js';

const TINTA = '#26242b', U = 320, tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
const jepit = (v, a, b) => Math.min(b, Math.max(a, v));

function badan(g) {
  const v = (tenang ? [0] : [1, 2, 3]).map(n => { const k = document.createElement('canvas'); k.width = k.height = U; const c = k.getContext('2d'); c.scale(U / 1000, U / 1000); g.forEach(o => gores(c, o, 0, n)); return k; });
  const d = v[0].getContext('2d').getImageData(0, 0, U, U).data, ada = (x, y) => d[(y * U + x) * 4 + 3] > 60; let x0 = U, x1 = 0, y0 = U, y1 = 0;
  for (let y = 0; y < U; y += 2) for (let x = 0; x < U; x += 2) if (ada(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 <= x0 || y1 <= y0) { x0 = y0 = 0; x1 = y1 = U; }
  // Badan jadi guntingan kertas: bagian dalam garis ditutup putih dan tepinya diberi bingkai.
  const luar = new Uint8Array(U * U), antre = []; const isi = (x, y) => { const i = y * U + x; if (x >= 0 && y >= 0 && x < U && y < U && !luar[i] && d[i * 4 + 3] <= 60) { luar[i] = 1; antre.push(i); } };
  for (let i = 0; i < U; i++) { isi(i, 0); isi(i, U - 1); isi(0, i); isi(U - 1, i); }
  while (antre.length) { const i = antre.pop(), x = i % U, y = (i - x) / U; isi(x + 1, y); isi(x - 1, y); isi(x, y + 1); isi(x, y - 1); }
  const m = document.createElement('canvas'); m.width = m.height = U; const mc = m.getContext('2d'), md = mc.createImageData(U, U); for (let i = 0; i < U * U; i++) if (!luar[i]) { md.data[i * 4] = md.data[i * 4 + 1] = 255; md.data[i * 4 + 2] = 251; md.data[i * 4 + 3] = 255; } mc.putImageData(md, 0, 0);
  v.forEach(k => { const c = k.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-over'; for (let a = 0; a < 16; a++) c.drawImage(m, Math.cos(a / 16 * 6.283) * 7, Math.sin(a / 16 * 6.283) * 7); c.drawImage(m, 0, 0); });
  x0 = Math.max(0, x0 - 8); y0 = Math.max(0, y0 - 8); x1 = Math.min(U, x1 + 8); y1 = Math.min(U, y1 + 8);
  const w = x1 - x0, h = y1 - y0;
  // Kaki menempel di titik terbawah gambar, tangan di sisi terluarnya.
  const kaki = [.32, .68].map(q => { const x = Math.round(x0 + w * q); for (let y = Math.min(U - 1, y1); y > y0 + h * .4; y--) if (ada(x, y) || ada(Math.min(U - 1, x + 4), y) || ada(Math.max(0, x - 4), y)) return [(x - x0) / w, (y - y0) / h]; return [q, .95]; });
  const ty = Math.round(y0 + h * .56), tangan = [1, -1].map(a => { for (let x = a > 0 ? x0 : x1; x >= x0 && x <= x1; x += a) if (ada(x, ty)) return [(x - x0) / w, .56]; return [a > 0 ? 0 : 1, .56]; });
  return { v, x0, y0, w, h, kaki, tangan };
}

export class Tokoh {
  constructor(id, nama, g) { Object.assign(this, { id, nama, x: null, y: null, arah: Math.random() > .5 ? 1 : -1, fase: Math.random() * 6, tunggu: 0, lompatan: [], ucap: null, label: '' }); this.ganti(g); }
  ganti(g) { this.b = badan(g); }
  bicara(teks, warna, lama = 3600) { this.ucap = { teks, warna, sampai: performance.now() + lama }; }
  lompat(n = 1) { const t = performance.now(); this.lompatan = Array.from({ length: n }, (_, i) => t + i * 480); }

  gambar(c, t, tinggi) {
    const b = this.b, ts = Math.floor(t / 85) * 85, f = ts / 1000 * 9 + this.fase, jalan = this.jalan, T = tinggi, panjang = T * .27;
    let s = (T - panjang * .8) / b.h; if (b.w * s > T * 1.15) s = T * 1.15 / b.w;
    const w = b.w * s, h = b.h * s; let naik = 0, gepeng = 1; const ini = this.lompatan.find(a => t >= a && t < a + 460);
    if (ini) { const u = (t - ini) / 460; naik = Math.sin(u * Math.PI) * T * .42; gepeng = u < .12 || u > .9 ? .86 : 1.07; } else if (jalan) { naik = Math.abs(Math.sin(f)) * T * .045; } else gepeng = 1 + Math.sin(ts / 420 + this.fase) * .018;
    c.save(); c.translate(this.x, this.y);
    c.fillStyle = 'rgb(20 40 20 / .22)'; c.beginPath(); c.ellipse(0, 0, w * .42 * (1 - naik / T), T * .045, 0, 0, 7); c.fill();
    const goyang = jalan ? Math.sin(f) * .055 : 0, dasar = -panjang - naik, tebal = Math.max(2.4, T * .038);
    c.strokeStyle = TINTA; c.lineCap = c.lineJoin = 'round'; c.lineWidth = tebal;
    const badanX = q => (q - .5) * w, badanY = q => dasar - h * gepeng + q * h * gepeng;
    b.kaki.forEach(([kx, ky], i) => {
      const x = badanX(kx) * this.arah, y = badanY(ky) - tebal, a = jalan && !ini ? Math.sin(f + i * Math.PI) : 0, fx = x + a * T * .13 * this.arah + (ini ? (i ? 1 : -1) * T * .05 : 0), fy = -naik * (ini ? .82 : 0) - Math.max(0, Math.cos(f + i * Math.PI)) * (jalan && !ini ? T * .06 : 0);
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + fx) / 2 + this.arah * T * .035, (y + fy) / 2, fx, fy - tebal * .4); c.lineTo(fx + this.arah * T * .085, fy - tebal * .4); c.stroke();
    });
    b.tangan.forEach(([tx, tyy], i) => {
      const x = badanX(tx) * this.arah, sisi = Math.sign(x) || (i ? 1 : -1), y = badanY(tyy), ayun = jalan && !ini ? Math.sin(f + i * Math.PI) * .5 : 0, angkat = ini ? -1.15 : this.ucap ? (sisi > 0 ? -.8 - Math.sin(ts / 110) * .25 : .75) : .75 + ayun;
      c.beginPath(); c.moveTo(x - sisi * tebal, y); c.quadraticCurveTo(x + sisi * T * .1, y + Math.sin(angkat) * T * .03, x + sisi * Math.cos(angkat) * T * .19, y + Math.sin(angkat) * T * .19); c.stroke();
    });
    c.rotate(goyang); c.scale(this.arah, 1);
    c.drawImage(b.v[Math.floor(t / 150 + this.fase) % b.v.length], b.x0, b.y0, b.w, b.h, -w / 2, dasar - h * gepeng, w, h * gepeng);
    c.restore(); this.atas = this.y - naik - panjang - h;
  }
}

export class Panggung {
  constructor(kanvas) { this.k = kanvas; this.c = kanvas.getContext('2d'); this.isi = new Map(); this.mode = 'bebas'; this.area = () => ({ x: 0, y: innerHeight * .74, w: innerWidth, h: innerHeight * .2 }); this.serpih = []; this.lalu = 0; requestAnimationFrame(t => this.putar(t)); }
  selaras(daftar) { for (const id of this.isi.keys()) if (!daftar.has(id)) this.isi.delete(id); }
  rayakan() { if (tenang) return; for (let i = 0; i < 90; i++) this.serpih.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * .7, v: 90 + Math.random() * 130, a: Math.random() * 6, w: WARNA[1 + i % 9], p: 10 + Math.random() * 14 }); }

  tinggi(a, n) { return this.mode === 'tepi' ? 84 : this.mode === 'baris' ? jepit(Math.min(a.h * .66, a.w / n * .92), 34, 96) : this.mode === 'podium' ? jepit(Math.min(a.h * .4, a.w / 4.6), 60, 150) : jepit(Math.min(a.w * .3, Math.min(a.h, innerHeight * .36) * .56), 56, 150) * (n > 6 ? .78 : 1); }
  atur(o, i, n, a, T, d, t) {
    if (this.mode === 'tepi') { // berjalan di tepi atas kertas
      const x = () => a.x + T * .6 + Math.random() * (a.w - T * 1.2); if (o.x === null) o.x = x(); o.tuju ||= [x(), a.y]; o.y = o.tuju[1] = a.y;
    } else if (this.mode === 'bebas') {
      // Dari beberapa tempat acak dipilih yang paling jauh dari tokoh lain.
      const bw = a.w - T * 1.1, bh = Math.max(0, a.y + a.h - 30 - Math.max(a.tanah, a.y + T)), lain = [...this.isi.values()].filter(q => q !== o && q.x !== null).map(q => q.tuju || [q.x, q.y]);
      const tempat = () => Array.from({ length: 6 }, () => [a.x + T * .55 + Math.random() * bw, a.y + a.h - 30 - Math.random() * bh]).map(q => [q, Math.min(...lain.map(l => Math.hypot(l[0] - q[0], (l[1] - q[1]) * 1.6)), 1e4)]).sort((p, q) => q[1] - p[1])[0][0];
      if (o.x === null) [o.x, o.y] = tempat();
      if (!o.tuju || o.areaW !== a.w || o.areaY !== a.y) { o.tuju = tempat(); o.areaW = a.w; o.areaY = a.y; }
    } else if (this.mode === 'baris') { o.tuju = [a.x + a.w * (i + .5) / n, a.y + a.h - 40]; o.y = o.tuju[1]; o.tunggu = 0; }
    else { const s = [[.5, .52], [.21, .36], [.79, .26]][i] || [.5, 0], lebar = a.w / Math.max(1, n - 3); o.tuju = i < 3 ? [a.x + a.w * s[0], a.y + a.h - 24 - a.h * s[1] * .62] : [a.x + lebar * (i - 2.5), a.y + a.h - 30]; o.tunggu = 0; if (o.x === null || !o.podium) { [o.x, o.y] = o.tuju; o.podium = true; } }
    if (this.mode !== 'podium') o.podium = false;
    if (o.x === null) { o.x = -T; o.y = o.tuju[1]; }
    const dx = o.tuju[0] - o.x, dy = o.tuju[1] - o.y, j = Math.hypot(dx, dy), v = (this.mode === 'baris' ? Math.max(T * 3.2, a.w * .9) : T * .62) * d;
    if (t < o.tunggu) { o.jalan = false; return; }
    if (j <= Math.max(v, 1)) { o.x = o.tuju[0]; o.y = o.tuju[1]; o.jalan = false; if (this.mode === 'bebas' || this.mode === 'tepi') { o.tunggu = t + 900 + Math.random() * 3200; o.tuju = null; } }
    else { o.x += dx / j * v; o.y += dy / j * v; o.jalan = !tenang; if (Math.abs(dx) > 2) o.arah = Math.sign(dx); }
  }

  putar(t) {
    requestAnimationFrame(x => this.putar(x)); const d = Math.min(.05, (t - this.lalu) / 1000); this.lalu = t;
    const r = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight, c = this.c; if (this.k.width !== Math.round(W * r) || this.k.height !== Math.round(H * r)) { this.k.width = Math.round(W * r); this.k.height = Math.round(H * r); }
    c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, W, H);
    const a = this.area(), daftar = [...this.isi.values()]; if (this.urut) daftar.sort(this.urut); if (!a || !a.w) return;
    const T = this.tinggi(a, Math.max(daftar.length, 1)); daftar.forEach((o, i) => this.atur(o, i, daftar.length, a, T, tenang ? 1 : d, t));
    if (this.mode === 'podium') this.podium(a, daftar.length);
    const skala = o => (this.mode === 'bebas' ? .78 + .22 * jepit((o.y - a.y) / a.h, 0, 1) : this.mode === 'podium' && daftar.indexOf(o) > 2 ? .5 : 1);
    [...daftar].sort((p, q) => p.y - q.y).forEach(o => { c.globalAlpha = o.redup ? .38 : 1; o.gambar(c, t, T * skala(o)); c.globalAlpha = 1; });
    daftar.forEach(o => this.nama(o, T, daftar.length, a)); this.kotak = []; daftar.filter(o => o.ucap).sort((p, q) => q.ucap.sampai - p.ucap.sampai).map(o => this.balon(o, t, W, daftar.length)).reverse().forEach(f => f?.()); // yang terangkat digambar dulu, ekornya di belakang
    this.serpih = this.serpih.filter(s => (s.y += s.v * d) < H + 30); this.serpih.forEach(s => { const g = s.a + t / 260; c.strokeStyle = lilin(s.w); c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(s.x + Math.sin(g) * 18, s.y); c.lineTo(s.x + Math.sin(g) * 18 + Math.cos(g * 1.7) * s.p, s.y + Math.sin(g * 1.7) * s.p); c.stroke(); });
  }
  tulis(teks, x, y, u, warna, tebal = 700) { const c = this.c; c.font = `${tebal} ${u}px Grandstander, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#fff'; c.strokeText(teks, x, y); c.fillStyle = warna; c.fillText(teks, x, y); }
  nama(o, T, n, a) {
    if (this.mode === 'tepi') return;
    if (this.mode === 'podium' && [...this.isi.values()].sort(this.urut).indexOf(o) < 3) return this.tulis(o.nama, o.x, o.atas - 14, 17, TINTA, 800);
    const u = this.mode === 'baris' ? (n > 6 ? 12 : 14) : 15, lebar = this.mode === 'baris' ? a.w / n - 4 : 140; let s = o.nama; this.c.font = `700 ${u}px Grandstander`; while (s.length > 3 && this.c.measureText(s).width > lebar) s = s.slice(0, -2) + '…';
    this.tulis(s, o.x, o.y + 10, u, o.warnaNama || TINTA); if (o.label !== '') this.tulis(o.label, o.x, o.y + 10 + u, u, TINTA, 600);
  }
  balon(o, t, W, n) {
    if (t > o.ucap.sampai) { o.ucap = null; return; }
    const c = this.c, u = this.mode === 'baris' && n > 5 ? 14 : 16; c.font = `700 ${u}px Grandstander, sans-serif`; let s = o.ucap.teks; if (s.length > 26) s = s.slice(0, 25) + '…'; const w = c.measureText(s).width + 24, x = jepit(o.x, w / 2 + 6, W - w / 2 - 6); let y = Math.max(24, o.atas - 26); const awal = y, tabrak = () => this.kotak.some(k => Math.abs(k[0] - x) < (k[2] + w) / 2 + 4 && Math.abs(k[1] - y) < 38);
    while (y > 60 && tabrak()) y -= 6;
    // Di HP balon paling banyak dua tingkat supaya gambar tidak tertutup; yang terbaru didahulukan.
    if (this.mode === 'baris' && (awal - y > 42 || tabrak())) return; this.kotak.push([x, y, w]); const ekor = Math.max(y + 27, o.atas - 2); return () => {
    c.font = `700 ${u}px Grandstander, sans-serif`;
    c.fillStyle = o.ucap.warna || '#fff'; c.strokeStyle = TINTA; c.lineWidth = 2.6; c.lineJoin = 'round'; c.beginPath(); c.roundRect(x - w / 2, y - 17, w, 34, 14); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(o.x - 7, y + 15); c.lineTo(o.x + 1, ekor); c.lineTo(o.x + 8, y + 15); c.fill(); c.stroke(); c.fillRect(o.x - 6, y + 11, 13, 5);
    c.fillStyle = TINTA; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y + 1);
    };
  }
  podium(a, n) {
    const c = this.c; [[1, .21, .36, '#36b5e8', '2'], [2, .79, .26, '#f06ba8', '3'], [0, .5, .52, '#ffc915', '1']].forEach(([i, x, h, w, s]) => { if (i >= n) return; const lebar = a.w * .27, X = a.x + a.w * x - lebar / 2, Y = a.y + a.h - 24 - a.h * h * .62, t = a.y + a.h - 24 - Y; c.fillStyle = '#fff'; c.fillRect(X, Y, lebar, t); c.fillStyle = lilin(w, .16); c.fillRect(X, Y, lebar, t); c.strokeStyle = lilin(TINTA, .1); c.lineWidth = 5; c.strokeRect(X, Y, lebar, t); this.tulis(s, X + lebar / 2, Y + t / 2 + 2, Math.min(46, t * .7), TINTA, 900); });
  }
}

// Tokoh siap pakai bagi yang malas menggambar.
export function tokohAcak() {
  const r = Math.random, w = 1 + Math.floor(r() * 9), g = []; let i = 0; const t = (h, u, p) => g.push({ a: 't', i: i++, w: h, u, p: p.map(Math.round) }), bulat = (x, y, a, b, n = 22, k = 0) => Array.from({ length: n + 1 }, (_, j) => { const s = j / n * 6.4; return [x + Math.cos(s) * a * (1 + k * Math.sin(s * 3)), y + Math.sin(s) * b * (1 + k * Math.cos(s * 2))]; }).flat();
  const a = 210 + r() * 110, b = 230 + r() * 120, k = r() * .16; for (let q = 1; q > .1; q -= .2) t(w, 3, bulat(500, 540, (a - 40) * q, (b - 40) * q, 22, k)); t(0, 1, bulat(500, 540, a, b, 26, k));
  [-1, 1].forEach(s => { t(12, 3, [500 + s * 80, 470, 500 + s * 80 + 4, 474]); }); g.splice(-2); i = g.length;
  [-1, 1].forEach(s => t(0, 2, [500 + s * 85, 460, 500 + s * 85, 480])); t(0, 1, r() > .5 ? [410, 600, 450, 650, 500, 665, 550, 650, 590, 600] : bulat(500, 630, 40, 34, 12));
  const j = Math.floor(r() * 3), y = 540 - b; if (j === 0) for (let s = -2; s <= 2; s++) t(0, 1, [500 + s * 50, y + 20 + Math.abs(s) * 14, 500 + s * 74, y - 80]); if (j === 1) [-1, 1].forEach(s => t(w, 2, [500 + s * a * .5, y + 40, 500 + s * a * .75, y - 90, 500 + s * a * .9, y + 90])); if (j === 2) { t(1, 3, [420, y + 10, 580, y + 10]); t(1, 3, [500, y, 500, y - 60]); }
  return g.map(o => ({ ...o, p: o.p.map(v => jepit(v, -50, 1050)) }));
}

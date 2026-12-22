// Pemandangan dua gunung, gambar yang pernah dibuat semua anak Indonesia. Digores satu per satu saat halaman dibuka.
import { bibit, gores } from './krayon.js';

export function buatLatar(kanvas, jadi = false) {
  const c = kanvas.getContext('2d'); let langkah = [], jalan = 0, id = 0;

  function susun() {
    const s = kanvas.height / 1000, W = kanvas.width / s, m = W / 2, r = bibit(11), L = [];
    const garis = (h, l, p, klip) => L.push({ o: { h, l, i: L.length, p, dasar: klip ? .42 : 0 }, klip });
    const jalur = t => { const x = new Path2D(); t.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); return x; };
    // Mengisi bidang dengan arsir bolak-balik, dipecah supaya tampak digambar.
    const arsir = (titik, h, l, sudut, rapat = .72) => {
      const xs = titik.map(t => t[0]), ys = titik.map(t => t[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + l, ca = Math.cos(sudut), sa = Math.sin(sudut), klip = jalur(titik);
      let p = [], b = 1;
      for (let v = -R; v <= R; v += l * rapat) {
        const u = R * b, g = () => (r() - .5) * l * .5; b = -b;
        for (const k of [-1, -.33, .33, 1]) { const q = u * k, w = v + g(); p.push(cx + q * ca - w * sa, cy + q * sa + w * ca); }
        if (p.length >= 48) { garis(h, l, p, klip); p = p.slice(-2); }
      }
      if (p.length > 2) garis(h, l, p, klip);
    };
    const tepi = (titik, h, l, tutup = true) => { const p = []; const t = tutup ? [...titik, titik[0]] : titik; for (let i = 0; i < t.length - 1; i++) for (let u = 0; u < 1; u += .25) p.push(t[i][0] + (t[i + 1][0] - t[i][0]) * u + (r() - .5) * 5, t[i][1] + (t[i + 1][1] - t[i][1]) * u + (r() - .5) * 5); p.push(...t.at(-1)); garis(h, l, p); };
    const bulat = (x, y, q, n = 22) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.283) * q, y + Math.sin(i / n * 6.283) * q]);

    arsir([[0, 0], [W, 0], [W, 660], [0, 660]], '#6cc9f0', 34, -.32, .8);
    const surya = bulat(m + 4, 440, 98); arsir(surya, '#ffc915', 22, .7, .55); tepi(surya, '#f58220', 11);
    for (let i = 0; i < 15; i++) { const a = Math.PI + i / 14 * Math.PI; garis(i % 2 ? '#ffc915' : '#f58220', 13, [m + 4 + Math.cos(a) * 128, 440 + Math.sin(a) * 128, m + 4 + Math.cos(a) * (i % 2 ? 186 : 214), 440 + Math.sin(a) * (i % 2 ? 186 : 214)]); }
    const gunung = (x, y, k, a, h, h2) => { const t = [[x - k, 668], [x - k * .52, y + (668 - y) * .42], [x - 34, y + 12], [x, y], [x + 30, y + 16], [x + k * .5, y + (668 - y) * .44], [x + k, 668]]; arsir(t, h, 26, a, .6); arsir([[x, y], [x + 30, y + 16], [x + k * .5, y + (668 - y) * .44], [x + k, 668], [x + k * .1, 668]], h2, 24, a + .5, .95); tepi(t, '#26242b', 9, false); };
    for (let x = m - 760; x > -300; x -= 520) gunung(x, 440, 330, .9, '#8f86dc', '#6f62c4');
    for (let x = m + 790; x < W + 300; x += 520) gunung(x, 420, 340, -.9, '#8f86dc', '#6f62c4');
    gunung(m - 215, 330, 330, 1.0, '#5b86ea', '#2450c4'); gunung(m + 228, 292, 350, -1.0, '#4f79df', '#1f45ad');
    [[m - 210, 130, 1], [m + 250, 170, .8], [m - 560, 210, 1.1], [m + 640, 120, 1.2]].forEach(([x, y, k]) => [[-58, 8, 42], [0, -14, 56], [60, 10, 40]].forEach(([a, b, q]) => arsir(bulat(x + a * k, y + b * k, q * k, 14), '#ffffff', 26 * k, .2, .5)));
    [[m - 60, 238], [m + 40, 200], [m + 110, 246]].forEach(([x, y]) => garis('#26242b', 8, [x - 28, y - 10, x - 14, y - 20, x, y, x + 14, y - 20, x + 28, y - 10]));
    // Sawah berpetak dan jalan di tengah
    arsir([[0, 652], [W, 652], [W, 1000], [0, 1000]], '#7ac143', 34, .12, .62);
    [[-1, '#3fa34d'], [1, '#3fa34d']].forEach(([a, h]) => { for (let b = 0; b < 3; b++) { const y = 712 + b * b * 34 + b * 40; const p = []; for (let i = 0; i <= 12; i++) p.push(m + a * (90 + b * 60 + i * (W / 2) / 12), y + Math.sin(i * .9 + b) * 7); garis(h, 11, p); } });
    for (let i = 0; i < Math.min(90, W / 12); i++) { const y = 690 + r() * 120, x = r() * W, k = (y - 600) / 190; if (Math.abs(x - m) < 60 + (y - 650) * .7) continue; garis('#1f8f4e', 6 + k * 2, [x - 9 * k, y - 20 * k, x, y, x + 9 * k, y - 20 * k]); }
    const lorong = [[m - 12, 654], [m + 18, 654], [m + 70, 760], [m + 250, 1000], [m - 210, 1000], [m - 60, 790]]; arsir(lorong, '#d9a066', 28, 1.45, .55); tepi([[m - 12, 654], [m - 60, 790], [m - 210, 1000]], '#8a5030', 11, false); tepi([[m + 18, 654], [m + 70, 760], [m + 250, 1000]], '#8a5030', 11, false);
    const rumah = (x, y, k) => { const D = [[x - 62 * k, y], [x + 62 * k, y], [x + 62 * k, y - 78 * k], [x - 62 * k, y - 78 * k]], A = [[x - 88 * k, y - 74 * k], [x, y - 150 * k], [x + 88 * k, y - 74 * k]]; arsir(D, '#fff3c9', 18, 0, .5); arsir(A, '#e5352b', 18, .6, .5); tepi(D, '#26242b', 8); tepi(A, '#26242b', 8); arsir([[x - 14 * k, y], [x + 18 * k, y], [x + 18 * k, y - 50 * k], [x - 14 * k, y - 50 * k]], '#8a5030', 12, 1.5, .5); };
    const pohon = (x, y, k) => { arsir([[x - 11 * k, y], [x + 11 * k, y], [x + 9 * k, y - 90 * k], [x - 9 * k, y - 90 * k]], '#8a5030', 12, 1.5, .5); [[0, -140, 58], [-40, -104, 42], [42, -106, 44]].forEach(([a, b, q]) => arsir(bulat(x + a * k, y + b * k, q * k, 13), '#1f8f4e', 20, .8, .52)); };
    rumah(m - 178, 742, .82); pohon(m + 190, 742, .8); if (W > 1000) { pohon(m - 420, 770, 1.05); rumah(m + 470, 768, 1.05); pohon(m + 660, 752, .85); pohon(m - 700, 748, .9); }
    return L;
  }
  const satu = l => { c.save(); if (l.klip) c.clip(l.klip); gores(c, l.o); c.restore(); };
  function gambar(langsung) {
    cancelAnimationFrame(id); const d = Math.min(devicePixelRatio || 1, 1.5); kanvas.width = Math.round(innerWidth * d); kanvas.height = Math.round(Math.max(innerHeight, 480) * d);
    const s = kanvas.height / 1000; c.fillStyle = '#fdfdfb'; c.fillRect(0, 0, kanvas.width, kanvas.height); c.setTransform(s, 0, 0, s, 0, 0);
    langkah = susun(); jalan = 0; const mulai = performance.now(), lama = 2600;
    if (langsung) { langkah.forEach(satu); jalan = langkah.length; return; }
    (function maju(t) { const u = Math.min(1, (t - mulai) / lama), sampai = Math.ceil(langkah.length * (u * u * (3 - 2 * u))); for (; jalan < sampai; jalan++) satu(langkah[jalan]); if (jalan < langkah.length) id = requestAnimationFrame(maju); })(mulai);
  }
  let lebar = innerWidth, tinggi = innerHeight, jeda;
  // Tinggi yang berubah karena papan ketik HP tidak memicu gambar ulang.
  addEventListener('resize', () => { clearTimeout(jeda); jeda = setTimeout(() => { if (innerWidth !== lebar || innerHeight > tinggi) { lebar = innerWidth; tinggi = innerHeight; gambar(true); } }, 200); });
  gambar(jadi || matchMedia('(prefers-reduced-motion: reduce)').matches);
}

// Huruf judul dari goresan, tiap huruf satu warna.
const HURUF = [
  { h: '#e5352b', x: 0, p: [[92, 30, 74, 12, 44, 8, 18, 26, 8, 58, 18, 90, 46, 106, 76, 100, 94, 82]] },
  { h: '#f58220', x: 112, p: [[40, 44, 14, 56, 8, 80, 22, 102, 48, 104, 68, 86, 66, 58, 44, 44, 36, 45]] },
  { h: '#2450c4', x: 200, p: [[12, 46, 14, 72, 12, 106], [14, 70, 26, 52, 44, 44, 58, 50]] },
  { h: '#1f8f4e', x: 272, p: [[62, 54, 38, 44, 14, 58, 8, 82, 24, 104, 46, 98, 62, 74], [64, 46, 62, 76, 66, 98, 78, 104]] },
  { h: '#7c3fb0', x: 366, p: [[30, 10, 28, 50, 30, 88, 42, 104, 60, 100], [4, 46, 30, 44, 58, 42]] }
];
export function judul(kanvas) {
  const c = kanvas.getContext('2d'); kanvas.width = 880; kanvas.height = 250; let v = 0;
  const f = () => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 880, 250); c.setTransform(2, 0, 0, 2, 4, 6); HURUF.forEach((h, i) => h.p.forEach((p, j) => { const q = p.map((a, k) => a + (k % 2 ? 0 : h.x)); gores(c, { p: q, w: 0, h: '#ffffff', l: 34, i }, 0, 0); })); HURUF.forEach((h, i) => h.p.forEach((p, j) => gores(c, { p: p.map((a, k) => a + (k % 2 ? 0 : h.x)), h: h.h, l: 21, i: i * 5 + j }, 0, v * .32))); v = v % 3 + 1; };
  f(); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => { if (kanvas.offsetParent && !document.hidden) f(); }, 220);
}

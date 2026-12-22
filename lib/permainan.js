// Aturan main. Semua fungsi mengubah objek ruang di tempat dan tidak menyentuh jaringan atau database.
import { KATA } from './kata.js';

export const MAKS_PEMAIN = 10, LAMA_PILIH = 15e3, LAMA_UNGKAP = 7e3, TUNGGU_PENGGAMBAR = 12e3, TUNGGU_KETUA = 15e3, TUNGGU_LOBI = 90e3;
const acakDari = (a, acak) => a[Math.floor(acak() * a.length)];
export class Salah extends Error {}
const salah = p => { throw new Salah(p); };

export const buatRuang = kode => ({
  kode, fase: 'lobi', habis: null, atur: { ronde: 2, waktu: 80, kata: [] }, ketua: null, pemain: [],
  ronde: 0, sudah: [], penggambar: null, pilihan: [], kata: '', petunjuk: [], terpakai: [], ke: 0, hasil: [], alasan: ''
});

const hadir = r => r.pemain.filter(p => !p.putus);
export const cari = (r, id) => r.pemain.find(p => p.id === id);

export function gabung(r, { id, rahasia, nama }) {
  if (r.pemain.length >= MAKS_PEMAIN) salah(`Ruang ini sudah penuh, ${MAKS_PEMAIN} pemain.`);
  let n = nama, i = 2;
  while (r.pemain.some(p => p.nama.toLowerCase() === n.toLowerCase())) n = `${nama.slice(0, 13)} ${i++}`;
  r.pemain.push({ id, rahasia, nama: n, skor: 0, benar: false, dapat: 0, putus: null, samb: null });
  r.ketua ||= id;
}

export function keluarkan(r, id, now) {
  if (!cari(r, id)) return;
  r.pemain = r.pemain.filter(p => p.id !== id);
  if (r.ketua === id) r.ketua = (hadir(r)[0] || r.pemain[0])?.id || null;
  if (['pilih', 'gambar'].includes(r.fase)) { if (r.penggambar === id) ungkap(r, now, 'pergi'); else if (hadir(r).length < 2) ungkap(r, now, 'sepi'); else cekSelesai(r, now); }
}

export function mulai(r, id, now, acak = Math.random) {
  if (r.ketua !== id) salah('Hanya ketua ruang yang bisa memulai.');
  if (!['lobi', 'akhir'].includes(r.fase)) return false;
  if (hadir(r).length < 2) salah('Butuh minimal 2 pemain. Ajak satu teman lagi.');
  r.pemain = r.pemain.filter(p => !p.putus);
  r.pemain.forEach(p => { p.skor = 0; p.dapat = 0; p.benar = false; });
  Object.assign(r, { ronde: 1, sudah: [], terpakai: [], hasil: [] });
  giliranBaru(r, now, acak);
}

function giliranBaru(r, now, acak) {
  const siap = hadir(r);
  if (siap.length < 2) return tamat(r);
  let calon = siap.find(p => !r.sudah.includes(p.id));
  if (!calon) {
    if (r.ronde >= r.atur.ronde) return tamat(r);
    r.ronde++; r.sudah = []; calon = siap[0];
  }
  r.pemain.forEach(p => { p.benar = false; p.dapat = 0; });
  r.sudah.push(calon.id);
  // Separuh pilihan diambil dari kata titipan ketua selama masih ada.
  const sisa = a => a.filter(k => !r.terpakai.includes(k)), sendiri = sisa(r.atur.kata), umum = sisa(KATA).length > 3 ? sisa(KATA) : KATA, pilihan = [];
  while (pilihan.length < 3) { const s = sendiri.filter(k => !pilihan.includes(k)), k = s.length && acak() < .5 ? acakDari(s, acak) : acakDari(umum, acak); if (!pilihan.includes(k)) pilihan.push(k); }
  Object.assign(r, { fase: 'pilih', penggambar: calon.id, pilihan, kata: '', petunjuk: [], ke: r.ke + 1, habis: now + LAMA_PILIH, alasan: '' });
}
function tamat(r) { Object.assign(r, { fase: 'akhir', habis: null, penggambar: null, kata: '', pilihan: [] }); }

export function pilih(r, id, i, now) {
  if (r.fase !== 'pilih' || r.penggambar !== id || !r.pilihan[i]) return false;
  Object.assign(r, { fase: 'gambar', kata: r.pilihan[i], pilihan: [], habis: now + r.atur.waktu * 1000, petunjuk: [] });
  r.terpakai.push(r.kata);
}

export const rapikan = s => String(s).toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');
export function jarak(a, b) {
  let d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let kiri = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const atas = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, kiri + (a[i - 1] === b[j - 1] ? 0 : 1)); kiri = atas; } }
  return d[b.length];
}

export function tebak(r, id, teks, now) {
  const p = cari(r, id), t = rapikan(teks), k = rapikan(r.kata);
  if (r.fase !== 'gambar' || !p || p.id === r.penggambar || p.benar || !t || now >= r.habis) return { hasil: 'abai' };
  if (t !== k) return { hasil: k.length > 3 && jarak(t, k) === 1 ? 'hampir' : 'salah' };
  p.benar = true; p.dapat = 40 + Math.round(60 * (r.habis - now) / (r.atur.waktu * 1000)); p.skor += p.dapat;
  const g = cari(r, r.penggambar); if (g) { g.dapat += 25; g.skor += 25; }
  cekSelesai(r, now);
  return { hasil: 'benar' };
}
function cekSelesai(r, now) { if (r.fase === 'gambar' && hadir(r).every(p => p.benar || p.id === r.penggambar)) ungkap(r, now, 'semua'); }

function ungkap(r, now, alasan) {
  const g = cari(r, r.penggambar);
  if (r.kata) r.hasil.push({ ke: r.ke, kata: r.kata, oleh: g?.nama || 'Pemain yang keluar', benar: r.pemain.filter(p => p.benar).length });
  Object.assign(r, { fase: 'ungkap', habis: now + (r.kata ? LAMA_UNGKAP : 3000), alasan, pilihan: [] });
}

// Banyaknya huruf petunjuk saat tersisa sebagian waktu. Kata pendek tidak pernah terbuka semua.
const hurufKata = r => [...r.kata].map((h, i) => (/[\p{L}\p{N}]/u.test(h) ? i : -1)).filter(i => i >= 0);
const jatahPetunjuk = (n, bagian) => Math.max(0, Math.min(n - 2, (bagian <= .5 ? 1 : 0) + (bagian <= .25 ? Math.max(1, Math.floor(n / 6)) : 0)));

// Memajukan ruang sesuai waktu. Aman dipanggil berkali-kali; mengembalikan false bila tidak ada yang berubah.
export function maju(r, now, acak = Math.random) {
  let ubah = false;
  const ketua = cari(r, r.ketua);
  if ((!ketua || (ketua.putus && now - ketua.putus >= TUNGGU_KETUA)) && hadir(r).length) { r.ketua = hadir(r)[0].id; ubah = true; }
  if (r.fase === 'lobi') { const n = r.pemain.length; r.pemain = r.pemain.filter(p => !p.putus || now - p.putus < TUNGGU_LOBI); ubah ||= n !== r.pemain.length; }
  const g = cari(r, r.penggambar);
  if (['pilih', 'gambar'].includes(r.fase) && g?.putus && now - g.putus >= TUNGGU_PENGGAMBAR) { ungkap(r, now, 'pergi'); return true; }
  if (r.fase === 'gambar') {
    const huruf = hurufKata(r), jatah = jatahPetunjuk(huruf.length, (r.habis - now) / (r.atur.waktu * 1000));
    while (r.petunjuk.length < jatah) { r.petunjuk.push(acakDari(huruf.filter(i => !r.petunjuk.includes(i)), acak)); ubah = true; }
  }
  if (r.habis && now >= r.habis) {
    if (r.fase === 'pilih') pilih(r, r.penggambar, Math.floor(acak() * 3), now);
    else if (r.fase === 'gambar') ungkap(r, now, 'waktu');
    else if (r.fase === 'ungkap') giliranBaru(r, now, acak);
    ubah = true;
  }
  return ubah;
}

// Kapan `maju` perlu dipanggil lagi.
export function berikut(r) {
  const w = [];
  if (r.habis) { w.push(r.habis); if (r.fase === 'gambar') { const b = [.5, .25].find(x => jatahPetunjuk(hurufKata(r).length, x) > r.petunjuk.length); if (b) w.push(r.habis - r.atur.waktu * 1000 * b); } }
  r.pemain.forEach(p => { if (p.putus) { if (p.id === r.ketua) w.push(p.putus + TUNGGU_KETUA); if (p.id === r.penggambar) w.push(p.putus + TUNGGU_PENGGAMBAR); if (r.fase === 'lobi') w.push(p.putus + TUNGGU_LOBI); } });
  return w.length ? Math.min(...w) : null;
}

// Yang boleh dilihat satu pemain. Kata rahasia hanya untuk penggambar dan yang sudah menebak benar.
export function pandangan(r, id, now) {
  const saya = cari(r, id), tahu = r.fase === 'ungkap' || (r.fase === 'gambar' && (r.penggambar === id || saya?.benar));
  return {
    kode: r.kode, fase: r.fase, sisa: r.habis ? Math.max(0, r.habis - now) : null, ronde: r.ronde, ke: r.ke, ketua: r.ketua, saya: id, penggambar: r.penggambar, alasan: r.alasan,
    atur: { ronde: r.atur.ronde, waktu: r.atur.waktu, kata: id === r.ketua ? r.atur.kata : [] },
    pilihan: r.fase === 'pilih' && r.penggambar === id ? r.pilihan : [],
    kata: tahu ? r.kata : '', pola: r.fase === 'gambar' && !tahu ? [...r.kata].map((h, i) => (/[\p{L}\p{N}]/u.test(h) ? (r.petunjuk.includes(i) ? h : '_') : h)).join('') : '',
    pemain: r.pemain.map(p => ({ id: p.id, nama: p.nama, skor: p.skor, dapat: p.dapat, benar: p.benar, putus: !!p.putus })),
    hasil: r.fase === 'akhir' ? r.hasil : []
  };
}

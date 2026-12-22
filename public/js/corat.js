import { HAPUS, Lembar, NAMA, UKURAN, WARNA, pasangPena } from './krayon.js';
import { buatLatar, judul } from './latar.js';
import { Panggung, Tokoh, tokohAcak } from './tokoh.js';
import { Jaring } from './jaring.js';
import { bunyi, setBunyi } from './bunyi.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const baca = (k, l = localStorage) => { try { return JSON.parse(l.getItem(k)); } catch { return null; } }, simpan = (k, v, l = localStorage) => { try { v === null ? l.removeItem(k) : l.setItem(k, JSON.stringify(v)); } catch { /* penyimpanan dimatikan */ } };

const kodeUrl = () => (/^\/([a-zA-Z]{4})$/.exec(location.pathname)?.[1] || '').toUpperCase(), sesi = baca('corat-sesi', sessionStorage), lanjut = sesi?.kode && sesi.kode === kodeUrl();
buatLatar($('#latar'), !!lanjut); judul($('#judul'));
const orang = new Panggung($('#orang'));
let r = null, saya = null, faseLama = '', keLama = 0, akhirWaktu = 0, kirimanKu = [], tokohG = {}, layar = 'awal';
const daerah = { awal: '#tanahAwal', lobi: '#tanahLobi', main: '#tanahMain', akhir: '#tanahAkhir' };
// Tokoh hanya berjalan di tanah, yaitu di bawah kaki gunung.
orang.area = () => { const k = $(orang.mode === 'tepi' ? '#fAwal' : daerah[layar]).getBoundingClientRect(); return { x: k.x, y: k.y, w: k.width, h: k.height, tanah: innerHeight * .67 }; };

function pindah(l) {
  if (l !== layar) document.activeElement?.blur?.();
  layar = l; document.body.dataset.layar = l; Object.keys(daerah).forEach(n => { $('#' + n).hidden = n !== l; });
  orang.mode = innerWidth < 900 && l === 'awal' ? 'tepi' : innerWidth < 900 && l === 'main' ? 'baris' : l === 'akhir' ? 'podium' : 'bebas'; $('#pojok').hidden = l === 'awal';
}
// Papan ketik HP mengecilkan layar yang terlihat; permainan ikut menyesuaikan.
const vv = window.visualViewport, ukur = () => { document.documentElement.style.setProperty('--vh', (vv?.height || innerHeight) + 'px'); if (layar === 'main') scrollTo(0, 0); };
vv?.addEventListener('resize', ukur); addEventListener('resize', () => { ukur(); pindah(layar); }); ukur();

// ---------- Krayon ----------

function kotakKrayon(el, alat, hapus = true) {
  el.innerHTML = WARNA.map((w, i) => (i === HAPUS && !hapus ? '' : `<button type="button" data-w="${i}" aria-label="${NAMA[i]}" class="${i === HAPUS ? 'hapus' : ''}" style="--c:${w}"></button>`)).join('');
  const tandai = () => $$('button', el).forEach(b => b.setAttribute('aria-pressed', +b.dataset.w === alat.w));
  el.onclick = e => { const b = e.target.closest('button'); if (b) { alat.w = +b.dataset.w; tandai(); } }; tandai();
}

// ---------- Layar awal ----------

const alatPad = { w: 1, u: 2 }, pad = new Lembar($('#pad'));
const isiTokoh = () => pad.garis.map(g => ({ a: 't', i: g.i, w: g.w, u: g.u, p: g.p })).flatMap(o => { const h = []; for (let k = 0; k < o.p.length; k += 380) h.push({ ...o, i: o.i * 20 + k / 380, p: o.p.slice(Math.max(0, k - 2), k + 380) }); return h; });
function hidupkan() { // gambar di kertas langsung berjalan di pemandangan
  const g = isiTokoh(); $('#ajak').hidden = !!g.length; simpan('corat-tokoh', pad.garis);
  if (!g.length) return orang.isi.delete('aku');
  const ada = orang.isi.get('aku'); if (ada) ada.ganti(g); else { const t = new Tokoh('aku', $('#fAwal').nama.value.trim() || 'Kamu', g); orang.isi.set('aku', t); t.lompat(2); }
}
const penaPad = pasangPena(pad, { alat: () => alatPad, usai: hidupkan });
kotakKrayon($('#krayonPad'), alatPad);
$('#padUndo').onclick = () => penaPad.aksi('u'); $('#padHapus').onclick = () => penaPad.aksi('h');
$('#padAcak').onclick = () => { pad.isi(tokohAcak()); hidupkan(); };
const fA = $('#fAwal'); fA.nama.value = baca('corat-nama') || '';
fA.nama.oninput = () => { const t = orang.isi.get('aku'); if (t) t.nama = fA.nama.value.trim() || 'Kamu'; };
const lama = baca('corat-tokoh'); if (Array.isArray(lama) && lama.length) { pad.isi(lama.map(g => ({ a: 't', ...g }))); hidupkan(); }

function siapkanAwal() {
  const k = kodeUrl(); $('#utama').textContent = k ? `Masuk ruang ${k}` : 'Buat ruang'; $('.kode').hidden = !!k; $('#sendiri').hidden = !k;
  orang.isi.clear(); orang.urut = null; pindah('awal'); if (pad.garis.length) hidupkan();
}
function galatAwal(s) { const g = $('.galat', fA); g.textContent = s; g.hidden = !s; }
const kunciAwal = v => $$('#fAwal .tombol').forEach(b => { b.disabled = v; });
function berangkat(kode) {
  galatAwal(''); const nama = fA.nama.value.trim();
  if (!nama) { galatAwal('Isi namamu dulu.'); return fA.nama.focus(); }
  if (kode !== null && !/^[A-Z]{4}$/.test(kode)) { galatAwal('Kode ruang terdiri dari 4 huruf.'); return fA.kode.focus(); }
  if (!pad.garis.length) { pad.isi(tokohAcak()); hidupkan(); }
  simpan('corat-nama', nama); kunciAwal(true); bunyi('siap'); jaring.sambung({ t: kode === null ? 'buat' : 'masuk', kode, nama, g: isiTokoh() });
}
fA.addEventListener('submit', e => { e.preventDefault(); berangkat(kodeUrl() || (fA.kode.value.trim() ? fA.kode.value.trim().toUpperCase() : null)); });
$('#sendiri').onclick = () => { history.replaceState(null, '', '/'); galatAwal(''); siapkanAwal(); };
$('#masuk').onclick = () => berangkat(fA.kode.value.trim().toUpperCase());

// ---------- Jaringan ----------

const jaring = new Jaring({ status: ok => { $('#putus').hidden = ok; }, sibuk: () => r?.fase === 'gambar' && r.penggambar === saya, pesan: m => aksi[m.t]?.(m) });
const lembar = new Lembar($('#lembar'));
function pasangTokoh(id, g) { if (!g) return; tokohG[id] = g; const p = r?.pemain.find(x => x.id === id), ada = orang.isi.get(id); if (ada) ada.ganti(g); else if (p) orang.isi.set(id, new Tokoh(id, p.nama, g)); }

const aksi = {
  siap(m) {
    kunciAwal(false); saya = m.id; tokohG = m.tokoh; simpan('corat-sesi', jaring.akun, sessionStorage);
    if (kodeUrl() !== m.r.kode) history.replaceState(null, '', '/' + m.r.kode);
    if (orang.isi.has('aku')) orang.isi.clear();
    const aku = m.r.penggambar === saya && m.r.fase === 'gambar' && m.ke === keLama && kirimanKu.length;
    if (aku) kirimanKu.slice(m.ops.length).forEach(op => jaring.kirim({ t: 'g', op })); else { lembar.isi(m.ops); kirimanKu = m.r.penggambar === saya ? [...m.ops] : []; keLama = m.ke; }
    terima(m.r); if (m.r.fase === 'ungkap') lembar.hidup();
  },
  r: m => terima(m.r),
  tokoh: m => pasangTokoh(m.id, m.g),
  g(m) { if (m.ke === keLama) lembar.op(m.op); },
  gg(m) { if (m.ke === keLama && r?.penggambar !== saya) m.ops.forEach(o => lembar.op(o)); },
  ulang(m) { if (m.ke === keLama && r?.penggambar !== saya) lembar.isi(m.ops); },
  kata(m) { orang.isi.get(m.id)?.bicara(m.teks); if (m.id !== saya) bunyi('kata'); },
  hampir(m) { orang.isi.get(saya)?.bicara(`${m.teks}? Hampir!`, '#ffe48a', 4500); bunyi('hampir'); },
  benar(m) { const t = orang.isi.get(m.id); t?.bicara('Benar!', '#ffc915', 3000); t?.lompat(3); bunyi('benar'); },
  lompat(m) { orang.isi.get(m.id)?.lompat(1); },
  lembar(m) { const f = $(`#pameran [data-ke="${m.ke}"]`); if (f) { f.ops = m.ops; const l = f.lembar = new Lembar($('canvas', f)); l.isi(m.ops); } },
  keluar(m) { pulang(m.pesan); },
  galat(m) { kunciAwal(false); if (m.gagalMasuk) { simpan('corat-sesi', null, sessionStorage); if (m.hilang) history.replaceState(null, '', '/'); pulang(m.pesan); } else if (layar === 'lobi') $('#ketLobi').textContent = m.pesan; }
};
function pulang(pesan) { r = null; saya = null; faseLama = ''; $('#putus').hidden = true; $('#pemain').close(); siapkanAwal(); galatAwal(pesan || ''); }

// ---------- Permainan ----------

const nama = id => r.pemain.find(p => p.id === id)?.nama || 'Pemain';
const alat = { w: 0, u: 1 };
const pena = pasangPena(lembar, { alat: () => alat, boleh: () => r?.fase === 'gambar' && r.penggambar === saya, kirim: op => { kirimanKu.push(op); jaring.kirim({ t: 'g', op }); } });
kotakKrayon($('#krayonMain'), alat);
$('#ukuran').innerHTML = UKURAN.map((u, i) => `<button type="button" data-u="${i}" aria-label="${['Tipis', 'Sedang', 'Tebal', 'Sangat tebal'][i]}" style="--d:${[6, 12, 20, 30][i]}px"><i></i></button>`).join('');
const tandaiUkuran = () => $$('#ukuran button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.u === alat.u));
$('#ukuran').onclick = e => { const b = e.target.closest('button'); if (b) { alat.u = +b.dataset.u; tandaiUkuran(); } }; tandaiUkuran();
$('#undo').onclick = () => pena.aksi('u'); $('#bersih').onclick = () => pena.aksi('h');

function terima(baru) {
  r = baru; akhirWaktu = r.sisa === null ? 0 : performance.now() + r.sisa;
  const ganti = r.fase !== faseLama || r.ke !== keLama; faseLama = r.fase;
  if (r.ke !== keLama) { keLama = r.ke; pena.batal(); kirimanKu = []; lembar.isi([]); }
  orang.selaras(new Set(r.pemain.map(p => p.id)));
  r.pemain.forEach(p => { if (!orang.isi.has(p.id) && tokohG[p.id]) { const t = new Tokoh(p.id, p.nama, tokohG[p.id]); orang.isi.set(p.id, t); if (r.fase === 'lobi') t.lompat(2); } const t = orang.isi.get(p.id); if (t) { t.redup = p.putus; t.label = r.fase === 'lobi' || r.fase === 'akhir' && r.pemain.length < 4 ? '' : String(p.skor); t.warnaNama = p.id === r.penggambar ? '#c4231a' : p.benar ? '#17783f' : ''; } });
  const peringkat = [...r.pemain].sort((a, b) => b.skor - a.skor).map(p => p.id), tempat = r.pemain.map(p => p.id);
  orang.urut = r.fase === 'akhir' ? (a, b) => peringkat.indexOf(a.id) - peringkat.indexOf(b.id) : (a, b) => tempat.indexOf(a.id) - tempat.indexOf(b.id);
  if ($('#pemain').open) daftarPemain();
  if (r.fase === 'lobi') lobi(); else if (r.fase === 'akhir') { if (ganti) akhir(); $('#lagi').hidden = r.ketua !== saya; $('#tungguKetua').textContent = r.ketua === saya ? '' : `Menunggu ${nama(r.ketua)} memulai lagi.`; } else main(ganti);
}

function lobi() {
  pindah('lobi'); const ketua = r.ketua === saya, link = `${location.origin}/${r.kode}`, cukup = r.pemain.filter(p => !p.putus).length > 1;
  $('#kodeRuang').textContent = r.kode; $('#ajakWa').href = 'https://wa.me/?text=' + encodeURIComponent(`Main tebak gambar yuk! Kode ruang ${r.kode}\n${link}`);
  $('#fAtur').hidden = $('#mulai').hidden = !ketua; $('#mulai').disabled = !cukup;
  $('#ketLobi').textContent = !cukup ? 'Ajak minimal satu teman. Ketuk tanah untuk melompat.' : ketua ? `${r.pemain.length} pemain siap.` : `Menunggu ${nama(r.ketua)} memulai. Ketuk tanah untuk melompat.`;
  $$('#fAtur input[type=radio]').forEach(i => { i.checked = +i.value === r.atur[i.name]; });
}
$('#fAtur').addEventListener('change', e => { const { name, value } = e.target; jaring.kirim({ t: 'atur', [name]: name === 'kata' ? value.split(/[,\n]/) : +value }); });
$('#fAtur').addEventListener('submit', e => e.preventDefault());
$('#mulai').onclick = $('#lagi').onclick = () => { jaring.kirim({ t: 'mulai' }); };
$('#tanahLobi').onclick = () => jaring.kirim({ t: 'lompat' });
$('#salinLink').onclick = async e => { const l = `${location.origin}/${r.kode}`, b = e.target; try { await navigator.clipboard.writeText(l); b.textContent = 'Tersalin'; setTimeout(() => { b.textContent = 'Salin tautan'; }, 1500); } catch { prompt('Salin tautan ini:', l); } };

function main(ganti) {
  pindah('main'); const aku = r.penggambar === saya, t = $('#tirai'), diri = r.pemain.find(p => p.id === saya), g = nama(r.penggambar);
  $('#main').classList.toggle('bisa', aku && r.fase === 'gambar'); $('#meja').hidden = !(aku && r.fase !== 'ungkap'); $('#fTebak').hidden = aku && r.fase !== 'ungkap';
  $('#fTebak input').disabled = r.fase === 'pilih' || (r.fase === 'gambar' && diri?.benar); $('#fTebak input').placeholder = diri?.benar && r.fase === 'gambar' ? 'Kamu sudah benar' : r.fase === 'ungkap' ? 'Bilang sesuatu' : 'Tebak gambarnya'; $('#fTebak button').textContent = r.fase === 'ungkap' ? 'Kirim' : 'Tebak';
  $('#waktu').style.setProperty('--c', WARNA[1 + (r.ke - 1) % 9]);
  const pola = `<span class="pola" role="img" aria-label="${r.pola.replace(/_/g, 'kosong ')}">${[...r.pola].map(h => `<b class="${h === ' ' || h === '-' ? 'sela' : ''}">${h === '_' ? '&nbsp;' : h === ' ' ? '' : esc(h)}</b>`).join('')}</span>`;
  const isi = r.fase === 'pilih' ? `Ronde ${r.ronde} dari ${r.atur.ronde}` : r.fase === 'ungkap' ? (r.alasan === 'semua' ? 'Semua berhasil menebak!' : r.alasan === 'pergi' ? `${esc(g)} terputus` : r.alasan === 'sepi' ? 'Pemain lain pergi' : 'Waktu habis') : aku ? `Gambar: ${esc(r.kata)}` : diri?.benar ? `Benar, ${esc(r.kata)}` : pola;
  if ($('#petunjuk').dataset.isi !== isi) { $('#petunjuk').innerHTML = isi; $('#petunjuk').dataset.isi = isi; }
  if (!ganti && !t.hidden === (r.fase !== 'gambar')) return;
  t.hidden = r.fase === 'gambar'; t.className = r.fase === 'ungkap' ? 'pita' : '';
  if (r.fase === 'pilih') { bunyi('giliran'); t.innerHTML = aku ? `<h2>Giliranmu menggambar</h2><p>Pilih satu kata.</p>${r.pilihan.map((k, i) => `<button type="button" class="tombol ${['', 'biru', 'hijau'][i]}" data-i="${i}">${esc(k)}</button>`).join('')}` : `<h2>${esc(g)} menggambar</h2><p>Sedang memilih kata.</p>`; }
  if (r.fase === 'ungkap') { t.innerHTML = r.kata ? `<p>Jawabannya</p><h2>${esc(r.kata)}</h2>` : '<h2>Lanjut giliran berikutnya</h2>'; lembar.hidup(); r.pemain.forEach(p => { if (p.dapat) orang.isi.get(p.id)?.bicara('+' + p.dapat, '#ffc915', 4200); }); bunyi(r.pemain.some(p => p.benar) ? 'ungkap' : 'habis'); }
}
$('#tirai').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { $$('#tirai button').forEach(x => { x.disabled = true; }); jaring.kirim({ t: 'pilih', i: +b.dataset.i }); } };
$('#fTebak').addEventListener('submit', e => { e.preventDefault(); const i = e.target.teks, v = i.value.trim(); if (v && jaring.kirim({ t: 'tebak', teks: v })) i.value = ''; i.focus(); });
setInterval(() => { if (layar === 'main' && r) $('#waktu').style.setProperty('--sisa', Math.max(0, Math.min(1, (akhirWaktu - performance.now()) / (r.fase === 'gambar' ? r.atur.waktu * 1000 : r.fase === 'pilih' ? 15000 : 7000)))); }, 100);

function akhir() {
  pindah('akhir'); const u = [...r.pemain].sort((a, b) => b.skor - a.skor), seri = u.filter(p => p.skor === u[0]?.skor);
  $('#juara').textContent = !u.length || !u[0].skor ? 'Permainan selesai' : seri.length > 3 ? `Seri, ${seri.length} pemain sama kuat` : seri.length > 1 ? `Seri: ${new Intl.ListFormat('id').format(seri.map(p => p.nama))}` : `${u[0].nama} menang, ${u[0].skor} poin`;
  u.slice(0, 3).forEach((p, i) => { const t = orang.isi.get(p.id); if (t) { t.label = ''; t.lompat(6 - i * 2); } }); orang.rayakan(); bunyi('menang');
  $('#pameran').innerHTML = r.hasil.map(h => `<figure data-ke="${h.ke}"><button type="button" aria-label="Putar ulang gambar ${esc(h.kata)}"><canvas></canvas></button><figcaption><strong>${esc(h.kata)}</strong>oleh ${esc(h.oleh)}<br><button type="button" class="teks" data-unduh style="border:0;width:auto;display:inline;line-height:inherit;background:none">Simpan gambar</button></figcaption></figure>`).join('') || '<p>Belum ada gambar kali ini.</p>';
  r.hasil.forEach(h => jaring.kirim({ t: 'lihat', ke: h.ke }));
}
$('#pameran').onclick = e => {
  const b = e.target.closest('button'), f = e.target.closest('figure'); if (!b || !f?.lembar) return;
  if ('unduh' in b.dataset) { const k = document.createElement('canvas'); k.width = k.height = 1080; const c = k.getContext('2d'); c.fillStyle = '#fffefb'; c.fillRect(0, 0, 1080, 1080); const l = document.createElement('canvas'); l.width = l.height = 1080; const x = { k: l, c: l.getContext('2d'), garis: f.lembar.garis }; Lembar.prototype.semua.call(x); c.drawImage(l, 0, 0); k.toBlob(z => { const a = document.createElement('a'); a.href = URL.createObjectURL(z); a.download = `corat-${$('strong', f).textContent.replace(/[^\p{L}\p{N}]+/gu, '-')}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); return; }
  // Putar ulang goresan demi goresan
  clearInterval(f.jam); const l = f.lembar, ops = f.ops; l.isi([]); let i = 0; const tiap = Math.max(1, Math.ceil(ops.length / 110)); f.jam = setInterval(() => { for (let n = 0; n < tiap && i < ops.length; n++) l.op(ops[i++]); if (i >= ops.length) { clearInterval(f.jam); l.hidup(); setTimeout(() => l.diam(), 2500); } }, 33);
};

// ---------- Pemain dan suara ----------

function daftarPemain() { $('#pemain ul').innerHTML = r.pemain.map(p => `<li><span>${esc(p.nama)}${p.id === saya ? ' (kamu)' : ''}${p.id === r.ketua ? ', ketua' : ''}${p.putus ? ', terputus' : ''}</span>${r.ketua === saya && p.id !== saya ? `<button type="button" class="teks" data-usir="${p.id}">Keluarkan</button>` : ''}</li>`).join(''); }
$('#pemainBuka').onclick = () => { daftarPemain(); $('#pemain').showModal(); }; $('#tutup').onclick = () => $('#pemain').close();
$('#pemain ul').onclick = e => { const id = e.target.dataset.usir; if (id && confirm(`Keluarkan ${nama(id)}?`)) jaring.kirim({ t: 'usir', id }); };
$('#keluar').onclick = () => { if (!confirm('Keluar dari ruang ini?')) return; jaring.kirim({ t: 'keluar' }); simpan('corat-sesi', null, sessionStorage); setTimeout(() => { jaring.tutup(); history.replaceState(null, '', '/'); pulang(''); }, 150); };
const tSuara = $('#suara'), pasangSuara = v => { setBunyi(v); simpan('corat-suara', v); tSuara.setAttribute('aria-pressed', v); tSuara.textContent = v ? 'Suara: nyala' : 'Suara: mati'; };
pasangSuara(baca('corat-suara') !== false); tSuara.onclick = () => pasangSuara(tSuara.getAttribute('aria-pressed') !== 'true');

// Kembali ke ruang setelah halaman dimuat ulang.
siapkanAwal();
if (lanjut) { jaring.akun = sesi; jaring.sambung(); }

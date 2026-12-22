// Sambungan WebSocket yang menyambung ulang sendiri. Server gratis memutus tiap 5 menit, jadi sambungan
// diganti diam-diam sebelum itu terjadi, sebisanya bukan saat pemain ini sedang menggambar.
export class Jaring {
  constructor({ pesan, status, sibuk }) { this.pesan = pesan; this.status = status; this.sibuk = sibuk; this.s = null; this.akun = null; this.jeda = 400; this.tanya = 0;
    setInterval(() => this.periksa(), 10000); addEventListener('online', () => this.periksa()); document.addEventListener('visibilitychange', () => { if (!document.hidden) this.periksa(); }); }
  // HP yang pindah jaringan sering memegang sambungan mati tanpa tahu. Pertanyaan yang tak dijawab berarti sambung ulang.
  periksa() {
    const s = this.s; if (!s) return;
    if (this.tanya && Date.now() - this.tanya > 6000) { this.tanya = 0; this.s = null; s.onclose = s.onmessage = null; s.close(); this.status(false); this.sambung(); return; }
    if (!this.tanya && this.kirim({ t: 'p' })) this.tanya = Date.now();
  }
  sambung(awal) {
    const s = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/ws`), lama = this.s; let siap = false;
    const batas = setTimeout(() => s.close(), 12000);
    s.onopen = () => s.send(JSON.stringify(awal || { t: 'masuk', ...this.akun }));
    s.onmessage = e => {
      const m = JSON.parse(e.data); if (s === this.s) this.tanya = 0;
      if (m.t === 'siap') { siap = true; clearTimeout(batas); this.s = s; this.tanya = 0; this.akun = { kode: m.r.kode, id: m.id, rahasia: m.rahasia }; this.jeda = 400; if (lama && lama !== s) { lama.onclose = lama.onmessage = null; lama.close(); } clearTimeout(this.jam); const mulai = Date.now(), ganti = () => { if (this.sibuk() && Date.now() - mulai < 280000) this.jam = setTimeout(ganti, 2000); else this.sambung(); }; this.jam = setTimeout(ganti, 150000); this.status(true); }
      if (m.t === 'galat' && m.gagalMasuk && m.sementara && this.akun) return s.close(); // server tersendat saat sambung ulang: coba lagi, jangan keluar dari ruang
      if (m.t === 'keluar' || (m.t === 'galat' && m.gagalMasuk)) { this.akun = null; clearTimeout(this.jam); s.onclose = null; s.close(); this.s = null; }
      if (m.t !== 'p') this.pesan(m);
    };
    s.onclose = () => { clearTimeout(batas); if (siap && this.s !== s) return; if (this.s === s) this.s = null; if (!this.akun) return this.pesan({ t: 'galat', gagalMasuk: true, pesan: 'Tidak bisa terhubung. Periksa internet, lalu coba lagi.' }); if (!this.s) this.status(false); setTimeout(() => { if (this.akun && !this.s) this.sambung(); }, this.jeda); this.jeda = Math.min(this.jeda * 1.8, 8000); };
  }
  kirim(m) { if (this.s?.readyState === 1) { this.s.send(JSON.stringify(m)); return true; } return false; }
  tutup() { this.akun = null; clearTimeout(this.jam); if (this.s) { this.s.onclose = null; this.s.close(); this.s = null; } }
}

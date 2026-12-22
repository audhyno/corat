# Corat

Tebak gambar bareng teman, 2 sampai 10 pemain. Tiap pemain menggambar tokohnya sendiri dengan krayon, lalu tokoh itu hidup: berjalan di lobi, menonton, melompat saat tebakan benar, dan berdiri di podium. Tanpa akun.

## Jalankan di komputer

```
npm install
npm run dev      # http://localhost:4175, data hanya di memori
npm test
```

## Susunan

| Tempat | Isi |
| --- | --- |
| `lib/permainan.js` | Aturan main: giliran, skor, petunjuk huruf, waktu. Tidak menyentuh jaringan |
| `lib/kata.js` | Daftar kata |
| `lib/soket.js` | Penghubung pemain lewat WebSocket |
| `lib/gudang.js` | LISTEN/NOTIFY Postgres, supaya pemain di instance server yang berbeda tetap satu ruang |
| `public/js/krayon.js` | Mesin krayon dan lembar gambar |
| `public/js/tokoh.js` | Tokoh hidup dan podium |
| `public/js/latar.js` | Pemandangan dua gunung |
| `public/js/corat.js` | Layar dan alur permainan |

## Hal yang perlu diketahui

- Kata rahasia hanya dikirim ke penggambar dan pemain yang sudah menebak benar.
- Vercel memutus WebSocket setelah 5 menit. `public/js/jaring.js` membuka sambungan baru sebelum itu, dan menyambung ulang bila jaringan putus.
- Ruang yang tidak dipakai selama satu hari dihapus saat ada yang membuat ruang baru.

## Pasang

Butuh `DATABASE_URL` dan `DATABASE_URL_UNPOOLED` (Neon). LISTEN tidak bekerja lewat pooler, jadi yang kedua wajib ada. Buat tabel dengan `npm run siapkan`.

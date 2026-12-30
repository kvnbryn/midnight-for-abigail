# Midnight Capsule ✨

Website undangan / kartu ucapan interaktif bertema **pixel-art malam pergantian tahun** (100% kode & aset original milik sendiri, tanpa build tool, tinggal edit 1 file konfigurasi!).

## Cara Menjalankan
Cukup jalankan server statis sederhana di folder ini:
```powershell
python -m http.server 8765
```
Lalu buka `http://localhost:8765` di browser. (Bisa juga langsung deploy ke **Vercel**, **Netlify**, atau **GitHub Pages** karena semuanya file statis.)

## Cara Mengganti Isi (Foto, Teks, Musik, Surat)
Semua teks dan pengaturan ada di satu file: **`js/config.js`**.
- **Judul utama**: ubah `eyebrow`, `heroTitle`, `rooftopNeonText`, `finaleTitle`, dan `finaleYear`.
- **Foto kenangan (3 roket)**: ganti file di folder (format `.jpg`, `.png`, atau `.svg` semua didukung):
  - `assets/photos/photo-1.webp`
  - `assets/photos/photo-2.webp`
  - `assets/photos/photo-3.webp`
  lalu ubah `caption` di bagian `memories` dalam `js/config.js`.
- **Surat / detail undangan terakhir**: edit `letter.heading`, `letter.paragraphs`, dan `letter.signature`.
- **Musik latar (3-tier otomatis)**:
  1. **YouTube IFrame Player API** (`youtubeMusicId` di `js/config.js`) — default memakai *Iris — Goo Goo Dolls (Clyde Pianist Piano Cover)* (`t8RuSs57tko`). Bisa ganti dengan URL atau ID video YouTube mana saja!
  2. **MP3 Lokal Fallback** (`musicUrl` di `js/config.js`) — otomatis dipakai jika offline / YouTube diblokir / `youtubeMusicId` dikosongkan. Sudah termasuk **`assets/audio/midnight-theme.mp3`** (rekaman piano klasik Public Domain *Erik Satie — Gymnopédie No. 1*).
  3. **Musik Sintetis Bawaan** — otomatis aktif jika `youtubeMusicId` dan `musicUrl` sama-sama kosong atau gagal dimuat.

## Struktur File
- `index.html` — Struktur halaman & modal
- `css/style.css` — Styling retro pixel-art & layout responsif (desktop + mobile)
- `js/config.js` — Konfigurasi utama yang gampang diedit
- `js/pixelFont.js` — Font bitmap 5×7 & bentuk hati untuk kembang api
- `js/audio.js` — Musik kotak-musik + SFX kembang api & lonceng tengah malam
- `js/skyline.js` — Langit malam Bayer-dithered, kota pixel-art, menara jam, pagar atap, lampu gantung & 3 roket
- `js/fireworks.js` — Engine partikel kembang api, countdown, teks meledak & hujan glitter
- `js/app.js` — Alur interaktif dari awal sampai sandbox bebas

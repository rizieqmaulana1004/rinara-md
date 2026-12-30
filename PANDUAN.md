# Bot WA RYO-YAMADA-MD — Panduan Panel + Pairing

Bot WhatsApp unofficial (Baileys). Pakai nomor khusus bot, **jangan nomor utama** — risiko banned ada. Mode admin-only: bot cuma respon owner.

## 1. Siapkan panel
- Egg Node.js **20 atau 22**, RAM **≥ 1 GB**, disk ≥ 2 GB.
- Startup file: `index.js`
- Startup command (mode admin-only / self): `node index.js --self`
  - Tanpa `--self` bot jadi public, semua orang bisa pakai. Owner juga bisa ganti dari chat: `.self` / `.public`.

## 2. Upload
1. Upload `rinara-md-panel.zip` ke panel, extract di root server.
2. Pastikan `index.js`, `config.js`, `package.json`, folder `plugins/` ada di root (bukan di dalam subfolder).
3. Di console panel jalankan: `npm install` — tunggu sampai selesai (beberapa menit, 600+ plugin).
   - Kalau panel otomatis install saat start, langkah ini boleh dilewati.

## 3. Isi config.js (WAJIB sebelum start)
Edit `config.js`, ganti dua placeholder ini dengan nomor **owner/admin** dan nomor **bot** (format 62, tanpa +, tanpa spasi):
- `global.pairingNumber = '628xxxxxxxxxx'` → nomor bot yang mau di-pairing.
- `global.owner = [['628xxxxxxxxxx', 'Rizieq', true]]` → nomor owner yang boleh perintah.
  - Tambah admin lain: tambah baris `['628yyyyyyyyyy', 'Nama', true],`
- `global.pairingCode = ''` biarkan kosong (kode acak). Jangan pakai kode gampang ditebak.

Jangan isi `global.apikey` / `global.capikey` panel Pterodactyl kecuali memang mau pakai fitur panel; kosong/`-` aman.

## 4. Start + pairing
1. Klik **Start** di panel.
2. Console menampilkan **pairing code** 8 karakter.
3. Di HP nomor bot: WhatsApp → Setelan → **Perangkat tertaut** → **Tautkan perangkat** → **Tautkan dengan nomor telepon** → masukkan kode.
4. Sukses = console log bot online/terhubung. Sesi tersimpan di folder `sessions/` — **jangan upload/share folder ini ke siapa pun**, itu kunci akun WA bot.
5. Tes dari nomor owner: kirim `.menu` ke nomor bot.

## 5. Troubleshooting
- Pairing code gagal/expired: stop bot, hapus folder `sessions/`, start lagi, langsung masukkan kode baru.
- `Cannot find module`: jalankan `npm install` lagi di console.
- Bot tidak respon orang lain: itu mode `--self`, memang admin-only. `.public` kalau mau dibuka.
- Sticker/video error: panel perlu `ffmpeg`; kalau egg tidak ada, fitur itu saja yang gagal.
- Koneksi putus terus: pastikan bot tidak jalan di dua tempat sekaligus dengan sesi sama.

## Catatan keamanan (hasil audit)
- `main.js` ter-obfuscate dari repo aslinya — tidak bisa diaudit baris per baris. Risiko sisa ada; pakai nomor khusus bot, bukan nomor utama, dan jangan taruh token/password apa pun di server bot ini.
- Plugin owner berbahaya memang ada dan hanya owner: `.exec`/`$` (jalankan perintah server), `.getsession` (kirim file sesi), `.saveplugin`, backup. Karena itu owner list jangan ditambah sembarangan.
- Plugin sapaan owner lama (`_hilman.js`, nomor pembuat repo) sudah dihapus dari paket ini.
- Banyak plugin memanggil API pihak ketiga (downloader/AI/stalk/NSFW). Isi yang dikirim ke plugin itu lewat server pihak ketiga. Sesuai keputusan, tidak dimatikan karena admin-only.
- Jangan spam/broadcast massal — itu jalur tercepat nomor kena banned.

## Tools AKSPEN
Command: `.akspen` menu, `.kamus/.idiom/.istilah/.kolokasi/.aksara/.daerah/.ipa/.konjugasi <kata>`, `.hitung <teks>`.
Default lewat endpoint publik https://akspenrusa.my.id, tanpa token.
Opsional env di panel: `AKSPEN_API_URL`, atau langsung panel dataset `AKSPEN_PANEL_URL` + `AKSPEN_PANEL_TOKEN` (jangan hardcode/commit token).

## Analisis AKSPEN via WA
Command: `.analisis <teks>` (bab), `.dialog <teks>`, `.narasi <teks>` — bisa juga reply teks lalu ketik command-nya. Teks 50–12.000 karakter, jeda 10 detik, satu analisis per orang dalam satu waktu. Mode `--self` tetap admin-only.
Provider AI OpenAI-compatible, isi env di panel hosting bot lalu restart (jangan hardcode/commit key):
- `AKSPEN_AI_BASE_URL` — muse2api `https://api.dunianaskah.my.id/v1`, Groq `https://api.groq.com/openai/v1`, Gemini `https://generativelanguage.googleapis.com/v1beta/openai`
- `AKSPEN_AI_MODEL` — mis. `muse-chat`, `openai/gpt-oss-20b`, `gemini-2.5-flash`
- `AKSPEN_AI_API_KEY` — key provider
Hasil detail 450-650 kata: skor total + skor 5 aspek (masing-masing /20), kekuatan, masalah prioritas (Tinggi/Sedang/Rendah) dengan bukti kutipan teks, saran revisi konkret dengan contoh sebelum→sesudah, dan langkah berikutnya. Statistik teks dihitung sistem, AI dilarang mengarang di luar teks. Hasilnya analisis AI, bukan penilaian admin.

# 🌙 Rinara-MD

**Web AKSPEN RUSA versi chat WhatsApp** — Komunitas Aksara Pena Seluruh Indonesia.

Remake bersih khusus AKSPEN: tanpa plugin generik warisan, tanpa API pihak
ketiga yang mati/tidak terverifikasi. Semua fitur lewat API/AI web AKSPEN yang sama
([akspenrusa.my.id](https://akspenrusa.my.id)), bukan provider/config terpisah.

## Fitur

### 👤 Akun
`.daftar Nama Lengkap | username | email | password` (chat pribadi) —
bikin akun AKSPEN yang sama kayak web, verifikasi email dikirim server.
`.tautkan email | password` (chat pribadi) — hubungkan nomor WA ke akun
web yang sudah ada; `.akunku` cek tautan, `.putuskan` memutusnya.
Tes & progres tercatat ke akun web yang sama.

### 📚 Belajar
- `.materi [kata]` — daftar materi bernomor dari web AKSPEN
- `.baca <nomor/slug>` — baca isi materi per bagian, `.lanjut` berikutnya
- `.tes <nomor/slug>` — Tes Pemahaman satu soal sekali jawab
  (A/B/C/D atau 1-4 via chat biasa, `batal` buat berhenti),
  hasil skor/lulus + badge sama kayak web
- `.progres` — progres belajar & badge akun tertaut
- `.novel [kata]` — novel member terbaru/cari
- `.info` — info komunitas + link resmi

Command belajar/akun tidak makan limit free harian.

### 🛠️ Tools bahasa & kepenulisan
`.tools` — 48 tools web jalan langsung di WA, per kategori + contoh
input + badge mode (⚡ lokal · 🤖 AI · 📚 kamus · 📝 sesi). Saring:
`.tools kepenulisan` / `.tools ai`. Pakai: `.tool <slug> <input>`,
mis. `.tool cek-ejaan <teks>`, `.tool tanya-ai <pertanyaan>`,
`.tool tes-cefr mulai` (jawab `.tool tes-cefr a`),
`.tool flashcard-srs mulai`. Shortcut lama tetap: `.kamus` · `.idiom` ·
`.istilah` · `.kolokasi` · `.aksara` · `.daerah` · `.ipa` ·
`.konjugasi` · `.hitung`. Tools AI/analisis lewat `.tool` kena limit
analisis yang sama kayak command langsungnya.

### ✍️ Analisis AI
`.analisis` (bab) · `.dialog` · `.narasi` — skor total + 5 aspek, kekuatan,
masalah prioritas dengan bukti kutipan, saran revisi konkret. Memakai AI web AKSPEN yang sama
(provider panel admin di server), bot cukup token bersama `AKSPEN_BOT_TOKEN`.

### ⭐ Premium & limit free
Member free: **20 command/hari, analisis 3/hari** (reset tengah malam WIB,
cek `.limit`). Premium berbayar: **tanpa limit harian**, analisis maks
24.000 karakter + jeda 3 detik. Harga/pembayaran tidak di-hardcode di bot;
owner aktifkan manual sesudah pembayaran di luar bot:
`.addprem <nomor> <hari>`, `.delprem <nomor>`, `.listprem`. User cek
`.premium`. Buat member bisa pakai, owner nyalakan mode `.public`.

### 👥 Grup (murni Baileys, tanpa API luar)
Member: `.infogrup` · `.listadmin` · `.totalchat`.
Admin grup: `.tagall` · `.hidetag` · `.tagadmin` · `.polling tanya | a | b` ·
`.welcome on/off` + `.setwelcome <teks @user @group>` ·
`.goodbye on/off` + `.setbye <teks>` · `.antilink on/off` (hapus link
non-admin) · `.antispam on/off` (>5 pesan/10 detik dihapus) ·
`.kick/add/promote/demote @nomor` (bisa banyak target) ·
`.open` · `.close` · `.opentime/closetime HH:MM` (jadwal WIB) ·
`.lockinfo` · `.unlockinfo` · `.setname` · `.setdesc` · `.setpp` ·
`.delpp` · `.linkgrup` · `.resetlink` · `.acc` · `.reject` ·
`.autoacc on/off` · `.del` (hapus pesan reply).

### 👑 Owner
`.ping` · `.self` (admin-only) · `.public` · `.restart`.
Sengaja tidak ada exec/getsession/saveplugin: permukaan bahaya dibuang.

## Jalan di PC / panel

Syarat: Node.js ≥ 20. Panel: egg Node 20/22, startup `index.js`, RAM ≥ 512 MB.

```bash
npm install
# edit config.js: pairingNumber (nomor bot) + owners (nomor admin)
# atau env: BOT_NUMBER, OWNER_NUMBERS, AKSPEN_BOT_TOKEN
npm start
```

Console menampilkan pairing code → di HP nomor bot: WhatsApp → Perangkat
tertaut → Tautkan perangkat → Tautkan dengan nomor telepon → masukkan kode.
Tes dari nomor owner: `.menu`.

Mode awal **self/admin-only**. Owner bisa `.public` kalau mau dibuka member.

## Catatan

- Bot unofficial (Baileys): pakai nomor khusus bot, jangan nomor utama,
  jangan spam/broadcast massal — risiko banned ada.
- Folder `sessions/` adalah kunci akun WA bot: jangan upload/share.
- Secret hanya lewat env, jangan commit.
- Lisensi GPL-3.0-or-later.

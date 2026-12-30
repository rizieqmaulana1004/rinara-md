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
Baca materi & novel hanya di web AKSPEN, tidak di bot.

### 📖 Materi & novel
Baca materi dan novel hanya di web AKSPEN
([akspenrusa.my.id/materi](https://akspenrusa.my.id/materi) ·
[akspenrusa.my.id/novel](https://akspenrusa.my.id/novel)), tidak di bot.
`.info` — info komunitas + link resmi.

Command akun tidak makan limit free harian.

### 🛠️ Tools bahasa & kepenulisan
`.tools` — 48 tools web jalan langsung di WA. Command ringkas:
`.ai <tanya>` Tanya AI, `.eja <teks>` cek ejaan, `.kamus <kata>`,
`.analisis <teks>`, `.cefr mulai`, `.fc mulai`. Daftar lengkap +
contohnya ada di `.tools`. Command panjang lama tetap jalan.

### ✍️ Analisis AI
`.analisis` (bab) · `.dialog` · `.narasi` — skor total + 5 aspek, kekuatan,
masalah prioritas dengan bukti kutipan, saran revisi konkret. Memakai AI web AKSPEN yang sama
(provider panel admin di server), bot cukup token bersama `AKSPEN_BOT_TOKEN`.

### ⭐ Premium AI (generator, khusus premium)
`.generator` menu-nya. `.genjudul` ide judul + tagline · `.gencover`
cover novel (gambar) · `.genbab` draf bab · `.genlanjut` lanjutkan
teks/bab · `.gentokoh` profil tokoh · `.genhook` hook pembuka ·
`.genending` penutup cerita · `.genworld` worldbuilding. Teks lewat
`POST /bot/analyze` kind `gen-*`, cover lewat `POST /bot/cover`
(respons gambar URL atau base64, dua-duanya dikirim sebagai gambar).
Member free dapat upsell, tidak membakar limit harian; owner selalu bisa.

### ⭐ Premium & limit free
Member free: **20 command/hari, analisis 3/hari** (reset tengah malam WIB,
cek `.limit`). Premium berbayar: **tanpa limit harian**, analisis maks
24.000 karakter + jeda 3 detik + Generator AI di atas. Harga/pembayaran tidak di-hardcode di bot;
owner aktifkan manual sesudah pembayaran di luar bot:
`.addprem <nomor> <hari>`, `.delprem <nomor>`, `.listprem`. User cek
`.premium`. Buat member bisa pakai, owner nyalakan mode `.public`.

### 👥 Grup (murni Baileys, tanpa API luar)
Member: `.infogrup` · `.listadmin` · `.totalchat` · `.getbio @nomor`
(bio WA member) · `.react <emoji>` (reply pesan) ·
`.upvote` / `.downvote` / `.checkvote` (ikut vote admin).
Admin grup: `.tagall` · `.hidetag` · `.tagadmin` · `.totag` (reply,
teruskan + tag semua) · `.polling tanya | a | b` ·
`.vote <topik>` + `.delvote` (voting setuju/tidak, satu suara per
orang) · `.sider` (member belum pernah chat) ·
`.invite <nomor>` (kirim link undangan ke satu nomor) ·
`.mute on/off` (bot diam: command member diabaikan, admin tetap) ·
`.welcome on/off` + `.setwelcome <teks @user @group>` ·
`.goodbye on/off` + `.setbye <teks>` · `.antilink on/off` (hapus link
non-admin) · antilink per jenis `.antilinkgc` (grup WA) `.antilinkwa`
`.antilinktt` `.antilinkig` `.antilinkyt` `.antilinkfb` `.antilinktg`
on/off · `.antispam on/off` (>5 pesan/10 detik dihapus) ·
`.antitoxic on/off` + `.addbadword/.delbadword/.listbadword` (kata
kasar bawaan + custom per grup dihapus) ·
`.ephemeral 24jam/7hari/90hari/off` (pesan sementara grup) ·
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
npm install  # termasuk sharp + ffmpeg-static buat sticker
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

### 🎮 Fun, RPG, Islami, Konverter (lokal, tanpa API luar)
`.fun` game/cek persen/suit/ttt/tebak/werewolf · `.rpg` profil RPG,
daily/kerja/berburu/mancing/nambang/quest/toko/transfer koin game ·
`.menfess` anonim aman · `.store` katalog komunitas · `.islami`
asmaul husna/doa/dzikir/hijriah/kiblat · `.konverter` sticker gambar/video,
QR teks, kalkulator, satuan, encoding, hash, password, sertifikat teks.
Semua ditulis ulang lokal; fitur API luar mati, NSFW, stalk, spam,
bug/crash, exec/getsession tidak dipasang.

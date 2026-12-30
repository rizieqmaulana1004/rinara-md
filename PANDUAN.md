# Panduan Rinara-MD (Remake AKSPEN)

Rinara-MD adalah web AKSPEN versi chat WhatsApp: semua fitur lewat API/AI web AKSPEN yang sama.

Bot WhatsApp unofficial (Baileys), khusus AKSPEN RUSA. Pakai nomor khusus
bot, **jangan nomor utama**. Mode awal admin-only (self).

## PC (Windows)
1. Install Node.js 20+ dari nodejs.org.
2. Extract zip, buka PowerShell di folder bot.
3. `npm install  # termasuk sharp + ffmpeg-static buat sticker` — tunggu selesai.
4. Edit `config.js`: `pairingNumber` = nomor bot, `owners` = nomor admin
   (format 62, tanpa +). Atau set env `BOT_NUMBER` + `OWNER_NUMBERS`.
5. Analisis memakai AI web AKSPEN: set env `AKSPEN_BOT_TOKEN`
   (token yang sama dengan env server AKSPEN).
6. `npm start` → console menampilkan pairing code.
7. HP nomor bot: WhatsApp → Perangkat tertaut → Tautkan perangkat →
   Tautkan dengan nomor telepon → masukkan kode.
8. Tes dari nomor owner: `.menu`, `.kamus rindu`, `.tools`.

## Panel (Pterodactyl)
Egg Node 20/22, startup file `index.js`, RAM ≥ 512 MB. Upload zip, extract
di root, `npm install` di console, edit `config.js`/env, Start, pairing
seperti di atas.

## Premium & limit free
Free: 20 command/hari + analisis 3/hari, reset tengah malam WIB (`.limit`).
Premium: tanpa limit + Generator AI (`.generator`, `.genjudul`,
`.gencover`, `.genbab`, `.genlanjut`, `.gentokoh`, `.genhook`,
`.genending`, `.genworld`; free dapat upsell, owner selalu bisa).
Harga/pembayaran di luar bot, owner aktifkan manual:
`.addprem 628xxxxxxxxxx 30`, `.delprem 628xxxxxxxxxx`, `.listprem`.
User cek: `.premium`. Member baru bisa pakai sesudah owner `.public`.

## Troubleshooting
- Pairing gagal/expired: stop, hapus folder `sessions/`, start, langsung
  masukkan kode baru.
- Bot tidak respon orang lain: mode self, memang admin-only. `.public` buat buka.
- Analisis bilang belum dikonfigurasi: env AI belum diisi, restart sesudah isi.
- `Cannot find module`: `npm install` lagi.
- Jangan jalanin bot di dua tempat dengan sesi sama.

## Fitur grup
Bot harus jadi admin grup buat kick/add/promote/demote, antilink/antispam,
open/close, setname/setdesc/setpp, link, acc. Nyalakan per grup dari chat:
`.welcome on`, `.antilink on`, `.antispam on`, `.autoacc on`.
Teks sambutan: `.setwelcome Halo @user, selamat datang di @group!`
Jadwal: `.opentime 07:00` + `.closetime 22:00` (WIB), matikan `.opentime off`.

Fitur grup lain (admin grup): `.mute on` bot diam buat member (command
admin tetap jalan, `.mute off` buat nyalakan lagi), `.sider` cek member
yang belum pernah chat, `.vote <topik>` voting (member `.upvote` /
`.downvote` / `.checkvote`, admin `.delvote`), `.antitoxic on` hapus
kata kasar (+ `.addbadword <kata>`, `.delbadword <kata>`,
`.listbadword`), antilink per jenis `.antilinkgc/.antilinkwa/.antilinktt/
.antilinkig/.antilinkyt/.antilinkfb/.antilinktg on/off`,
`.ephemeral 24jam/7hari/90hari/off` pesan sementara,
`.invite <nomor>` kirim link undangan ke satu nomor, `.totag` reply
pesan buat meneruskan + tag semua member. Member bisa `.getbio @nomor`
dan `.react <emoji>` sambil reply pesan.

## Daftar akun
Member daftar dari chat pribadi bot: `.daftar Nama Lengkap | username | email | password` — akunnya sama kayak web AKSPEN, klik link verifikasi di email.

## Materi & novel
Baca materi dan novel hanya di web AKSPEN (akspenrusa.my.id/materi dan
akspenrusa.my.id/novel), tidak di bot. Buat menautkan akun: di chat
pribadi bot ketik `.tautkan email | password` (email+password akun web
AKSPEN), lalu hapus pesan password itu. `.akunku` cek tautan,
`.putuskan` memutusnya. Fitur akun butuh env `AKSPEN_BOT_TOKEN`
di bot sama dengan di server AKSPEN.

## Fun, RPG, Islami, Konverter
Ketik `.fun`, `.rpg`, `.islami`, atau `.konverter` buat menu tiap
kategori. Semua lokal tanpa API luar. RPG/menfess/store menyimpan data
di `database.json` bot; backup file itu kalau pindah panel/PC.

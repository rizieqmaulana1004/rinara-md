<div align="center">

# 🌙 Rinara-MD

### Bot WhatsApp admin AKSPEN RUSA

Kamus, tools bahasa, dan analisis naskah — langsung dari chat,
tanpa buka web.

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-0b2a5b?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Baileys](https://img.shields.io/badge/Baileys-Multi--Device-0b2a5b?style=flat-square&logo=whatsapp&logoColor=white)](https://github.com/WhiskeySockets/Baileys)
[![AKSPEN RUSA](https://img.shields.io/badge/AKSPEN-RUSA-1d6fb8?style=flat-square)](https://akspenrusa.my.id)
[![License](https://img.shields.io/github/license/rizieqmaulana1004/rinara-md?style=flat-square&color=0b2a5b)](LICENSE)
[![Stars](https://img.shields.io/github/stars/rizieqmaulana1004/rinara-md?style=flat-square&color=1d6fb8)](https://github.com/rizieqmaulana1004/rinara-md/stargazers)
[![Forks](https://img.shields.io/github/forks/rizieqmaulana1004/rinara-md?style=flat-square&color=1d6fb8)](https://github.com/rizieqmaulana1004/rinara-md/forks)

</div>

---

Rinara-MD adalah bot WhatsApp multi-device yang dipakai admin
[AKSPEN RUSA](https://akspenrusa.my.id) — Komunitas Aksara Pena
Seluruh Indonesia. Basisnya sistem plugin modular: satu fitur satu
file di folder `plugins/`, dimuat otomatis tanpa restart.

Secara bawaan bot jalan dalam mode **admin-only** (`--self`): hanya
nomor owner yang direspons. Mode publik bisa dibuka dari chat owner
kalau memang dibutuhkan.

## Yang bisa dilakukan Rinara

### 📚 Tools AKSPEN

Tools belajar dari web AKSPEN, diakses lewat chat. Datanya diambil
dari API publik AKSPEN, jadi hasilnya sama dengan yang tampil di web.

| Command | Fungsi |
|---|---|
| `.akspen` | Menu tools AKSPEN |
| `.kamus <kata>` | Arti kata |
| `.idiom <frasa>` | Makna idiom |
| `.istilah <kata>` | Istilah |
| `.kolokasi <kata>` | Kolokasi |
| `.aksara <teks>` | Konversi aksara |
| `.daerah <kata>` | Bahasa daerah |
| `.ipa <kata>` | Transkripsi IPA |
| `.konjugasi <kata>` | Konjugasi |
| `.hitung <teks>` | Hitung kata & karakter |

### ✍️ Analisis naskah

Rubrik yang sama dengan analisis di web AKSPEN — skor, ringkasan,
kekuatan, masalah, dan saran perbaikan.

| Command | Fungsi |
|---|---|
| `.analisis <teks>` | Analisis bab |
| `.dialog <teks>` | Analisis dialog |
| `.narasi <teks>` | Analisis narasi |

Teks juga bisa dikirim dengan cara reply pesan berisi naskah, lalu
ketik command-nya. Panjang teks 50–12.000 karakter. Provider AI
diatur lewat environment variable di panel hosting (lihat
[Konfigurasi](#konfigurasi)) — tidak ada API key yang disimpan di
repo ini.

### 🧩 Plugin umum

Selain tools AKSPEN, Rinara membawa ratusan plugin bawaan per
kategori: AI chat, downloader, sticker maker, game, manajemen grup,
converter, dan utility lain. Daftar lengkapnya ada di folder
`plugins/` dan menu bot (`.menu`).

## Menjalankan

Butuh Node.js 20+, npm, ffmpeg (sticker/video), dan nomor WhatsApp
khusus bot.

```bash
git clone https://github.com/rizieqmaulana1004/rinara-md.git
cd rinara-md
npm install
```

> Aset biner (gambar/audio) di repo ini disimpan sebagai file `.b64`.
> Pulihkan dulu sebelum menjalankan:
>
> ```bash
> find . -name '*.b64' | while read f; do base64 -d "$f" > "${f%.b64}"; done
> ```

Lalu edit `config.js`: isi `global.pairingNumber` dengan nomor bot
dan `global.owner` dengan nomor admin (format `62…`, tanpa `+` dan
spasi). Setelah itu:

```bash
node index.js --self
```

Console akan menampilkan pairing code. Di HP nomor bot buka
WhatsApp → **Perangkat tertaut** → **Tautkan perangkat** →
**Tautkan dengan nomor telepon**, lalu masukkan kodenya. Sesi
tersimpan di folder `sessions/` — folder itu kunci akun bot, jangan
pernah dibagikan atau di-commit.

Untuk hosting panel (Pterodactyl dan sejenisnya): egg Node.js 20/22,
startup file `index.js`, RAM disarankan ≥ 1 GB.

## Konfigurasi

Semua rahasia lewat environment variable di panel, bukan di kode:

| Env | Fungsi |
|---|---|
| `AKSPEN_API_URL` | Base URL API AKSPEN (opsional, bawaan endpoint publik) |
| `AKSPEN_PANEL_URL` + `AKSPEN_PANEL_TOKEN` | Panel dataset langsung (opsional) |
| `AKSPEN_AI_BASE_URL` | Provider AI OpenAI-compatible untuk analisis |
| `AKSPEN_AI_MODEL` | Nama model provider AI |
| `AKSPEN_AI_API_KEY` | API key provider AI |

Contoh provider AI: muse2api, Groq, atau Gemini (endpoint
OpenAI-compatible masing-masing). Tanpa env AI, command analisis
membalas instruksi konfigurasi, bukan error.

Pengaturan bot lain (prefix, nama bot, mode pairing/QR) ada di
`config.js`. Prefix bawaan `.` dan bisa diganti dari chat owner.

## Struktur

```
rinara-md/
├── index.js      launcher + auto-restart
├── main.js       koneksi WhatsApp, login, loader plugin
├── handler.js    pemroses pesan & command
├── config.js     pengaturan bot
├── lib/          helper (termasuk klien API AKSPEN)
├── plugins/      semua fitur, per kategori
│   └── akspen/   tools & analisis AKSPEN
└── sessions/     sesi login (dibuat saat pairing, jangan di-commit)
```

Plugin baru cukup ditaruh di `plugins/<kategori>/nama.js` dengan
`handler.command`, `handler.help`, dan `handler.tags` — langsung
dimuat tanpa restart. Owner juga bisa menyimpan plugin lewat chat
dengan `.saveplugin`.

## Catatan penting

- Rinara memakai Baileys, jalur **unofficial** WhatsApp. Pakai nomor
  khusus bot, jangan nomor utama — risiko pembatasan/banned itu nyata,
  terutama kalau dipakai spam atau broadcast massal.
- Beberapa plugin memanggil API pihak ketiga; isi yang dikirim ke
  plugin tersebut melewati server pihak ketiga itu.
- Command owner tertentu (`.exec`, `.getsession`, `.saveplugin`)
  sangat sensitif. Jangan tambahkan nomor ke daftar owner sembarangan.

## Lisensi

GPL-3.0, lihat [LICENSE](LICENSE). Rinara-MD dikembangkan dari basis
bot WhatsApp plugin open-source berlisensi sama, lalu disesuaikan
untuk kebutuhan AKSPEN RUSA.

<div align="center">

**Rinara-MD** · [AKSPEN RUSA](https://akspenrusa.my.id) ·
Tidak Ada Tanduknya Tapi Ada Ilmunya

</div>

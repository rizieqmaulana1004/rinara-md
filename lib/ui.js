// Sistem tampilan Rinara-MD — bahasa visual bot WA premium, satu
// sistem buat SEMUA balasan: menu, tools, materi, baca, tes,
// analisis, novel, grup, premium, akun, error, welcome.
// Jangan bikin format sendiri di plugin/lib lain; pakai helper ini.
//
// Bentuk khasnya (ala bot WA premium, identitas AKSPEN navy/ice
// diterjemahkan ke teks karena WA tidak punya warna teks):
//
//   ╭─❒ 🌙 *JUDUL*
//   │ isi kartu, tiap baris di dalam box
//   │ ▸ label — *nilai*
//   ╰──────────────❒
//
//   Bacaan panjang (materi/analisis/hasil tools) pakai head():
//   header box di atas, isi polos biar enak dibaca & disalin,
//   footer box kecil di bawah buat aksi lanjut.
//
// Ikon tetap per fungsi, jangan ganti-ganti:
//   🌙 brand · 👤 akun · 📚 belajar · 🔤 tools bahasa · ✍️ analisis
//   📖 novel · 📝 tes · 🔎 hasil cari · 👥 grup · ⭐ premium
//   👑 owner · ✓ berhasil · ⚠️ gagal · ⏳ proses · 💡 tips
// Mode tools: ⚡ lokal · 🤖 AI · 📚 kamus/entries · 📝 sesi · 🌐 web
//
// Tipografi WA: *tebal* judul/nilai, _miring_ meta/catatan,
// `mono` command & contoh yang diketik user, URL polos klikabel.

export const LINE = '─'.repeat(14)
const TOP = '╭─❒'
const BOT = '╰──────────────❒'
const SIDE = '│'

// Baris-baris isi masuk box: tiap baris diberi │, baris kosong
// jadi │ saja biar boxnya tidak putus.
const boxed = (body) => String(body ?? '')
  .split('\n')
  .map(l => (l.trim() ? `${SIDE} ${l}` : SIDE))
  .join('\n')

// Judul kartu/kepala bacaan dipertahankan apa adanya (judul materi
// jangan berubah); judul panel kategori yang di-uppercase.
const titleLine = (icon, title, upper = false) =>
  `${TOP} ${icon} *${upper ? String(title).toUpperCase() : title}*`

// Kartu standar: header dekoratif + isi di dalam box + penutup.
// Ikon bisa diganti status (ok/err) tanpa mengubah bentuknya.
export const card = (title, body = '', icon = '🌙') =>
  titleLine(icon, title) + (body ? `\n${boxed(body)}` : '') + `\n${BOT}`

// Kepala bacaan panjang: header box + subjudul, isi sesudahnya
// polos (tidak di-box) supaya materi/analisis nyaman dibaca.
export const head = (icon, title, sub = '') =>
  `${titleLine(icon, title)}${sub ? `\n${SIDE} _${sub}_` : ''}\n${BOT}`

// Hero menu: sapaan besar di atas panel-panel menu.
export const hero = (title, lines = []) => card(title, lines.join('\n'))

// Panel kategori di menu/.tools: judul panel + baris-barisnya
// (cmd/row/bullet) dalam satu box tertutup rapi.
export const panel = (icon, title, lines = []) =>
  `${titleLine(icon, title, true)}\n${lines.filter(Boolean).join('\n')}\n${BOT}`

// Judul kelompok di dalam kartu (kompat: buka panel baru).
export const section = (icon, title) => `\n${titleLine(icon, title, true)}`

// Baris command di dalam panel/kartu: mono yang diketik user,
// deskripsi menjorok di bawahnya, tetap di dalam box.
export const cmd = (c, desc = '') =>
  `${SIDE} ▸ \`${c}\`${desc ? `\n${SIDE}    ${desc}` : ''}`

// Baris command satu baris di panel (menu .tools yang panjang):
// command mono + catatan pendek di kanan.
export const cmdLine = (c, noteText = '') =>
  `${SIDE} ▸ \`${c}\`${noteText ? ` ${noteText}` : ''}`

// Baris data label — nilai (di dalam kartu; kartu yang nge-box).
export const row = (label, value) => `▸ ${label} — *${value}*`

// Baris daftar polos.
export const bullet = (text) => `▸ ${text}`

// Item bernomor (materi, novel, hasil tools): penanda ❒, judul
// tebal, meta miring, isi/ekstra polos.
export const item = (i, title, meta = '', extra = '') =>
  `❒ *${i}. ${title}*${meta ? `\n_${meta}_` : ''}${extra ? `\n${extra}` : ''}`

// Tautan berlabel: label tebal, URL polos menjorok (klikabel).
export const link = (label, url) => `▸ *${label}*\n   ${url}`

// Bar kemajuan 10 blok, nilai dijepit 0..max.
export const bar = (value, max, width = 10) => {
  const filled = max > 0
    ? Math.round(Math.min(Math.max(value / max, 0), 1) * width) : 0
  return '▰'.repeat(filled) + '▱'.repeat(width - filled)
}

export const note = (t) => `_${t}_`

// Lencana mode/status kecil, mis. badge('⚡ lokal').
export const badge = (t) => `〔 ${t} 〕`

// Status: bentuk sama persis kayak card, ikonnya yang bicara.
export const ok = (title, body = '') => card(title, body, '✓')
export const err = (title, body = '') => card(title, body, '⚠️')
export const loading = (title, body = '⏳ Lagi diproses, tunggu sebentar...') =>
  card(title, body, '⏳')

// Cara pakai: contoh mono persis seperti yang harus diketik.
export const usage = (title, example, extra = '') =>
  card(title, `💡 _Cara pakai_\n\`${example}\`${extra ? `\n\n${extra}` : ''}`, '🔤')

// Penutup bacaan panjang: box kecil berisi aksi lanjut/sumber.
export const footer = (t) =>
  `\n\n${TOP} 💡 *LANJUT*\n${boxed(`▸ ${String(t).split('\n').join('\n   ')}`)}\n${BOT}`

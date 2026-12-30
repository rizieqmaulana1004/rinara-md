// Sistem tampilan balasan Rinara-MD — satu bahasa visual buat SEMUA
// permukaan: menu, tools, materi, baca, tes, analisis, novel, grup,
// premium, akun, error. Semua balasan WAJIB lewat helper di sini;
// jangan bikin format sendiri di plugin/lib lain.
//
// Arah desain: editorial, bukan bingkai kotak. WhatsApp tidak punya
// warna teks, jadi identitas AKSPEN (navy/ice) diterjemahkan jadi:
//   🌙  tanda brand — hanya di kepala kartu (card)
//   🔹  aksen ice-blue — penanda kategori turunan
//   ▸   penanda daftar/command (geometris, tanpa emoji)
//   ─   garis pemisah halus di bawah judul & di atas footer
//   ▰▱  bar kemajuan (progres, skor tes, limit)
// Emoji lain hanya yang bermakna status/fungsi dan konsisten:
//   ✓ berhasil · ⚠️ gagal/peringatan · ⭐ premium · 👑 owner
//   ikon section tetap: 👤 akun · 📚 belajar · 🔤 tools bahasa
//   ✍️ analisis · 👥 grup · 📖 novel · 📝 tes · 🔎 hasil tools
//
// Tipografi WhatsApp:
//   *tebal*    judul, label penting, nilai data, nomor item
//   _miring_   subjudul, meta, catatan kecil
//   `mono`     command & contoh pakai (yang diketik user)
//   polos      isi/teks utama; URL polos biar tetap bisa diklik
//
// Hierarki tiap balasan: kepala (ikon + judul tebal + subjudul miring
// + garis) → isi (section/cmd/row/item) → footer garis + aksi lanjut.
export const LINE = '─'.repeat(18)

const header = (icon, title, sub = '') =>
  `${icon} *${title}*${sub ? `\n_${sub}_` : ''}\n${LINE}`

// Kartu standar: kepala brand 🌙 + garis + isi. Ikon bisa diganti
// untuk status (ok/err) tanpa mengubah bentuknya.
export const card = (title, body = '', icon = '🌙') =>
  header(icon, title) + (body ? `\n${body}` : '')

// Kepala bacaan panjang (daftar materi, isi materi, soal tes, hasil
// analisis/tools/novel): ikon fungsi + judul + subjudul konteks.
export const head = (icon, title, sub = '') => header(icon, title, sub)

// Judul kelompok di dalam kartu (menu, registry tools).
export const section = (icon, title) => `\n${icon ? `${icon} ` : ''}*${title}*`

// Baris command: mono yang diketik user, deskripsi menjorok di bawah.
export const cmd = (c, desc = '') =>
  `▸ \`${c}\`${desc ? `\n   ${desc}` : ''}`

// Baris data label — nilai.
export const row = (label, value) => `▸ ${label} — *${value}*`

// Baris daftar polos.
export const bullet = (text) => `▸ ${text}`

// Item bernomor (materi, novel, hasil tools): judul tebal, meta
// miring, isi/ekstra polos.
export const item = (i, title, meta = '', extra = '') =>
  `*${i}. ${title}*${meta ? `\n_${meta}_` : ''}${extra ? `\n${extra}` : ''}`

// Tautan berlabel: label tebal, URL polos menjorok (tetap klikabel).
export const link = (label, url) => `▸ *${label}*\n   ${url}`

// Bar kemajuan 10 blok, nilai dijepit 0..max.
export const bar = (value, max, width = 10) => {
  const filled = max > 0
    ? Math.round(Math.min(Math.max(value / max, 0), 1) * width) : 0
  return '▰'.repeat(filled) + '▱'.repeat(width - filled)
}

export const note = (t) => `_${t}_`

// Status: bentuk sama persis kayak card, ikonnya yang bicara.
export const ok = (title, body = '') => card(title, body, '✓')
export const err = (title, body = '') => card(title, body, '⚠️')

// Cara pakai: contoh mono persis seperti yang harus diketik.
export const usage = (title, example, extra = '') =>
  card(title, `_Cara pakai_\n\`${example}\`${extra ? `\n\n${extra}` : ''}`)

// Penutup bacaan panjang: garis + aksi lanjut/catatan sumber.
export const footer = (t) =>
  `\n${LINE}\n▸ ${String(t).split('\n').join('\n   ')}`

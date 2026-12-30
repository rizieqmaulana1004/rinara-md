// Tools web AKSPEN versi WhatsApp penuh: 32 slug yang di registry
// web berkind "web" (dulu cuma info + link) sekarang jalan di WA.
// Ditambah 3 slug analisis (analisis-bab/dialog/narasi, sudah jalan
// lewat lib/analisis.js) total 35 slug web-only feasible di WA;
// 12 slug entries + hitung-kata memang sudah jalan sebelumnya.
//
// Mode per slug:
//   lokal   — dihitung di bot, tanpa API/AI (heuristik jujur,
//             dilabeli "cek lokal", bukan penilaian admin/AI)
//   ai      — analyze(kind=slug) ke AI web AKSPEN (lib/analisis.js),
//             bot tidak pegang key provider
//   entries — cari di API entries web, format dibedakan per slug
//   sesi    — sesi sederhana per pengirim di memori bot (jawab
//             lewat `.tool <slug> <jawaban>`, restart = mulai lagi)
import { analyze } from './analisis.js'
import { searchEntries, AKSPEN_WEB } from './akspen.js'
import { botApi, phoneOf, BotApiError } from './botapi.js'
import { formatAccount, formatProgress } from './belajar.js'
import { card, head, item, row, bullet, usage, err, ok, bar, footer, badge } from './ui.js'

export const MODE_BADGE = {
  lokal: '⚡ lokal', ai: '🤖 AI', entries: '📚 kamus',
  sesi: '📝 sesi', analisis: '✍️ AI', hitung: '⚡ lokal', web: '🌐 web',
}

// Meta 32 slug web: nama sama registry web, contoh input persis
// seperti yang diketik sesudah `.tool <slug> `.
export const WEB_TOOLS = {
  // ---- lokal ----
  'cek-ejaan': { name: 'Cek Ejaan PUEBI/EYD', mode: 'lokal', example: 'saya pergi kemana aja, ijin dulu ya' },
  'nama-tokoh': { name: 'Generator Nama Tokoh', mode: 'lokal', example: 'perempuan jawa' },
  'cek-kemiripan': { name: 'Cek Kemiripan Teks', mode: 'lokal', example: '<teks A> | <teks B>' },
  'konsistensi-tokoh': { name: 'Konsistensi Tokoh & Timeline', mode: 'lokal', example: '<teks bab>' },
  'plot-hole': { name: 'Cek Plot Hole', mode: 'lokal', example: '<teks bab>' },
  'show-dont-tell': { name: "Show Don't Tell", mode: 'lokal', example: '<teks bab>' },
  'cek-pov': { name: 'Cek POV', mode: 'lokal', example: '<teks bab>' },
  'tata-bahasa': { name: 'Tata Bahasa & Imbuhan', mode: 'lokal', example: 'memperjuangkan' },
  'struktur-kalimat': { name: 'Struktur Kalimat SPOK', mode: 'lokal', example: 'Rina membaca novel di perpustakaan.' },
  'puisi': { name: 'Puisi, Pantun & Haiku', mode: 'lokal', example: '<baris 1> / <baris 2> / <baris 3> / <baris 4>' },
  'pacing-cliffhanger': { name: 'Pacing & Cliffhanger', mode: 'lokal', example: '<teks bab>' },
  'suara-tokoh-dialog': { name: 'Suara Tokoh & Dialog Tag', mode: 'lokal', example: '<teks berisi dialog>' },
  'linimasa-sastra': { name: 'Linimasa Sastra', mode: 'lokal', example: '1920' },
  'false-friends-phrasal-irregular': { name: 'False Friends & Phrasal Verbs', mode: 'lokal', example: 'actually' },
  'bank-kutipan': { name: 'Bank Kutipan', mode: 'lokal', example: 'perjuangan' },
  // ---- AI via analyze(kind=slug) ----
  'tanya-ai': { name: 'Tanya AI', mode: 'ai', min: 3, example: 'apa beda POV orang pertama dan ketiga?' },
  'translate': { name: 'Penerjemah', mode: 'ai', min: 2, example: 'id>en rindu itu berat' },
  'prompt-latihan': { name: 'Prompt Latihan', mode: 'ai', min: 3, example: 'latihan dialog dua tokoh yang berbohong' },
  'judul-blurb': { name: 'Judul, Logline & Blurb', mode: 'ai', min: 20, example: '<sinopsis ceritamu>' },
  'outline-beat': { name: 'Outline & Beat Sheet', mode: 'ai', min: 20, example: '<premise ceritamu>' },
  'koreksi-kalimat': { name: 'Koreksi Kalimat', mode: 'ai', min: 3, example: 'I goes to school yesterday' },
  'sinopsis-pitch-query': { name: 'Sinopsis, Pitch & Query', mode: 'ai', min: 50, example: '<ringkasan naskahmu>' },
  'riset-sitasi-pustaka': { name: 'Riset, Sitasi & Pustaka', mode: 'ai', min: 10, example: 'APA: Kartini, Habis Gelap Terbitlah Terang, 1911' },
  'kuis-pemahaman-teks': { name: 'Kuis Pemahaman Teks', mode: 'ai', min: 100, example: '<teks bacaan>' },
  'close-reading-klasik': { name: 'Close Reading Klasik', mode: 'ai', min: 50, example: '<cuplikan teks klasik>' },
  'gaya-penulis-klasik': { name: 'Gaya Penulis Klasik', mode: 'ai', min: 100, example: '<teksmu, bandingkan gaya klasik>' },
  // ---- entries ----
  'konkordansi-klasik': { name: 'Konkordansi Klasik', mode: 'entries', example: 'cinta' },
  'perpustakaan-klasik': { name: 'Perpustakaan Klasik', mode: 'entries', example: 'kartini' },
  'kosakata-bacaan-flashcard': { name: 'Kosakata dari Bacaan', mode: 'entries', example: '<teks bacaan>' },
  // ---- sesi ----
  'tes-cefr': { name: 'Tes Level CEFR', mode: 'sesi', example: 'mulai' },
  'flashcard-srs': { name: 'Flashcard SRS & Kosakata', mode: 'sesi', example: 'mulai' },
  'riwayat-analisis': { name: 'Riwayat Analisis', mode: 'sesi', example: '' },
}
export const WEB_SLUGS = Object.keys(WEB_TOOLS)
export const AI_SLUGS = new Set(WEB_SLUGS.filter(s => WEB_TOOLS[s].mode === 'ai'))
// Slug analisis lama: sudah jalan via analyze(kind=extra).
export const ANALISIS_SLUGS = { 'analisis-bab': 'analisis', 'analisis-dialog': 'dialog', 'analisis-narasi': 'narasi' }

// ---------- helper teks ----------
export const wordsOf = (t) => String(t || '').toLowerCase().match(/[\p{L}][\p{L}'-]*/gu) || []
export const sentencesOf = (t) => String(t || '').split(/(?<=[.!?…])\s+/).map(s => s.trim()).filter(Boolean)
export const paragraphsOf = (t) => String(t || '').split(/\n\s*\n|\n/).map(s => s.trim()).filter(Boolean)
export function freqOf(words) {
  const f = new Map()
  for (const w of words) f.set(w, (f.get(w) || 0) + 1)
  return f
}
export const topOf = (freq, n = 5) => [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, n)
// Perkiraan suku kata Indonesia: gugus vokal (diftong ai/au/oi/ei
// dihitung satu), minimal 1.
export function syllables(word) {
  const w = String(word || '').toLowerCase().replace(/[^a-zà-ÿ]/g, '')
  if (!w) return 0
  const groups = w.match(/ai|au|oi|ei|[aeiou]/g)
  return Math.max(1, groups ? groups.length : 1)
}
const STOP = new Set(('yang dan di ke dari ini itu dengan untuk pada adalah tidak ada akan saya aku dia ia mereka kami kita kamu anda juga atau tapi tetapi karena saat ketika sudah belum bisa dapat lebih sangat hanya saja pun lah kah nya ada dalam oleh sebagai tentang antara setelah sebelum jika kalau maka namun sehingga agar supaya seperti menjadi telah sedang masih harus ingin mau tahu kata ujar tanya jawab').split(' '))
const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s
const pct = (a, b) => b ? Math.round((a / b) * 100) : 0
function editDistance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 0; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return dp[a.length][b.length]
}
// Nama tokoh dugaan: kata berkapital di tengah kalimat / sesudah
// tanda petik, bukan kata pertama kalimat.
export function namesOf(text) {
  const counts = new Map()
  for (const s of sentencesOf(text)) {
    const toks = s.match(/[\p{L}][\p{L}'-]*/gu) || []
    toks.forEach((tok, i) => {
      if (i > 0 && /^[A-ZÀ-Þ]/.test(tok) && tok.length > 2 && !/^[A-Z]+$/.test(tok))
        counts.set(tok, (counts.get(tok) || 0) + 1)
    })
  }
  return counts
}
export function dialoguesOf(text) {
  const out = []
  const re = /[“"]([^“”"]{2,})[”"]\s*,?\s*([A-Za-zÀ-ÿ]+)?\s*(berkata|bertanya|menjawab|berbisik|berteriak|ujar|tanya|jawab|sahut|seru|gumam|kata)?/g
  let m
  while ((m = re.exec(String(text || '')))) out.push({ text: m[1].trim(), who: m[2] || '', tag: m[3] || '' })
  return out
}
const needText = (slug, min = 30) => usage(WEB_TOOLS[slug].name,
  `.tool ${slug} ${WEB_TOOLS[slug].example}`,
  `Kirim teksnya (minimal ${min} karakter), atau reply teks lalu ketik \`.tool ${slug}\`.`)

// ---------- lokal: cek-ejaan ----------
const TIDAK_BAKU = {
  apotik: 'apotek', ijin: 'izin', jaman: 'zaman', kwalitas: 'kualitas', kwitansi: 'kuitansi',
  nasehat: 'nasihat', praktek: 'praktik', resiko: 'risiko', sistim: 'sistem', tehnik: 'teknik',
  telpon: 'telepon', utang: 'utang/hutang (baku: utang)', hutang: 'utang', aktifitas: 'aktivitas',
  analisa: 'analisis', antri: 'antre', atmosfir: 'atmosfer', bathin: 'batin', cidera: 'cedera',
  detil: 'detail', diagnosa: 'diagnosis', dirubah: 'diubah', dirumah: 'di rumah', disini: 'di sini',
  disitu: 'di situ', dimana: 'di mana', kemana: 'ke mana', darimana: 'dari mana', kesana: 'ke sana',
  kesini: 'ke sini', diatas: 'di atas', dibawah: 'di bawah', didalam: 'di dalam', diluar: 'di luar',
  didepan: 'di depan', dibelakang: 'di belakang', disamping: 'di samping', diantara: 'di antara',
  fotokopi: 'fotokopi', hakekat: 'hakikat', jadual: 'jadwal', karir: 'karier', kongkrit: 'konkret',
  kreatifitas: 'kreativitas', lembab: 'lembap', merubah: 'mengubah', obyek: 'objek', subyek: 'subjek',
  pejaman: 'pejaman', silahkan: 'silakan', sopir: 'sopir', standarisasi: 'standardisasi',
  tauladan: 'teladan', terimakasih: 'terima kasih', trampil: 'terampil', varietas: 'varietas',
  wujudkanlah: 'wujudkanlah', jendral: 'jenderal', propinsi: 'provinsi', rejeki: 'rezeki',
  sekedar: 'sekadar', sekertaris: 'sekretaris', ekstrim: 'ekstrem', komplek: 'kompleks',
  personil: 'personel', bis: 'bus', cendikiawan: 'cendekiawan', daftarkanlah: 'daftarkanlah',
}
function cekEjaan(text) {
  const temuan = []
  let fixed = String(text)
  for (const [salah, baku] of Object.entries(TIDAK_BAKU)) {
    const re = new RegExp(`\\b${salah}\\b`, 'gi')
    if (re.test(fixed) && salah !== baku.split(' ')[0]) {
      temuan.push(`*${salah}* → *${baku}*`)
      const ganti = baku.includes('(') ? baku.split(' ')[0] : baku
      fixed = fixed.replace(re, (m) => /^[A-Z]/.test(m) ? cap(ganti) : ganti)
    }
  }
  // di- pasif nempel vs di- tempat pisah: "di makan" dsb.
  const diPisah = fixed.match(/\bdi\s+(makan|minum|ambil|baca|tulis|lihat|dengar|buat|kirim|beri|taruh|letakkan|buka|tutup|pukul|kejar|tangkap)\b/gi)
  if (diPisah) for (const d of [...new Set(diPisah.map(s => s.toLowerCase()))]) {
    temuan.push(`*${d}* → *${d.replace(/\s+/, '')}* (di- pasif ditulis serangkai)`)
    fixed = fixed.replace(new RegExp(d.replace(/\s+/, '\\s+'), 'gi'), d.replace(/\s+/, ''))
  }
  const ulang = fixed.match(/\b(\p{L}+)\s+\1\b/giu)
  if (ulang) temuan.push(`Kata berulang berturut: ${[...new Set(ulang.map(s => `*${s.toLowerCase()}*`))].join(', ')}`)
  if (/\s+[,.!?;:]/.test(fixed)) { temuan.push('Spasi sebelum tanda baca (koma/titik nempel kata sebelumnya)'); fixed = fixed.replace(/\s+([,.!?;:])/g, '$1') }
  if (/[,.!?]{2,}/.test(fixed.replace(/\.\.\./g, ''))) temuan.push('Tanda baca ganda berurutan')
  for (const s of sentencesOf(fixed)) if (/^[a-zà-ÿ]/.test(s)) { temuan.push('Awal kalimat belum kapital'); break }
  fixed = fixed.replace(/(^\s*[a-zà-ÿ])|([.!?]\s+[a-zà-ÿ])/g, m => m.toUpperCase())
  const skor = Math.max(0, 100 - temuan.length * 12)
  const lines = [row('Skor ejaan (lokal)', `${skor}/100`), `   ${bar(skor, 100)}`, '']
  if (!temuan.length) lines.push('✓ Tidak ketemu salah ejaan umum. Tetap baca ulang ya, cek lokal tidak menangkap semua.')
  else lines.push('*Temuan*', ...temuan.slice(0, 15).map(bullet), '', '*Saran perbaikan*', fixed.slice(0, 900))
  return card('Cek Ejaan PUEBI/EYD', lines.join('\n'), '🔤')
}

// ---------- lokal: nama-tokoh ----------
const NAMA = {
  jawa: { perempuan: [['Sekar', 'bunga'], ['Ratri', 'malam'], ['Wulan', 'bulan'], ['Ayu', 'cantik'], ['Laras', 'selaras'], ['Dewi', 'dewi'], ['Kinanti', 'dituntun'], ['Puspita', 'bunga']], laki: [['Bima', 'kuat'], ['Arga', 'gunung'], ['Galih', 'inti hati'], ['Raka', 'kakak'], ['Bayu', 'angin'], ['Damar', 'pelita'], ['Lintang', 'bintang'], ['Satria', 'ksatria']], belakang: ['Prameswari', 'Nugroho', 'Saputra', 'Wibowo', 'Maharani', 'Pramudya', 'Kusuma', 'Hapsari'] },
  sunda: { perempuan: [['Neng', 'panggilan sayang'], ['Ratih', 'dewi bulan'], ['Sari', 'inti'], ['Tia', 'cahaya'], ['Wina', ''], ['Dian', 'pelita']], laki: [['Asep', ''], ['Dedi', ''], ['Ujang', ''], ['Galang', ''], ['Rizki', 'rezeki'], ['Fajar', 'pagi']], belakang: ['Permana', 'Suryana', 'Hidayat', 'Firmansyah', 'Anggraini', 'Nugraha'] },
  melayu: { perempuan: [['Siti', ''], ['Nur', 'cahaya'], ['Aminah', 'terpercaya'], ['Zahra', 'bunga'], ['Intan', 'permata'], ['Melati', 'bunga melati']], laki: [['Ahmad', 'terpuji'], ['Rizal', ''], ['Farhan', 'gembira'], ['Hakim', 'bijaksana'], ['Ilham', 'inspirasi'], ['Zaki', 'suci']], belakang: ['Abdullah', 'Rahman', 'Aziz', 'Hakim', 'Syah', 'Putra', 'Putri'] },
  arab: { perempuan: [['Layla', 'malam'], ['Aisha', 'hidup'], ['Maryam', ''], ['Fatimah', ''], ['Khadijah', ''], ['Salma', 'selamat']], laki: [['Omar', ''], ['Yusuf', ''], ['Bilal', ''], ['Tariq', 'bintang pagi'], ['Hamza', 'singa'], ['Khalid', 'abadi']], belakang: ['Al-Farsi', 'Haddad', 'Nasser', 'Aziz', 'Rahman', 'Saleh'] },
  eropa: { perempuan: [['Elena', 'cahaya'], ['Clara', 'terang'], ['Sophia', 'bijaksana'], ['Isabella', ''], ['Freya', 'dewi Nordik'], ['Amelia', '']], laki: [['Lucas', 'cahaya'], ['Elias', ''], ['Victor', 'pemenang'], ['Felix', 'beruntung'], ['Hugo', 'pikiran'], ['Arthur', '']], belakang: ['Moreau', 'Lindqvist', 'Kovacs', 'Marchetti', 'Novak', 'Fischer'] },
  jepang: { perempuan: [['Yuki', 'salju'], ['Hana', 'bunga'], ['Aiko', 'anak cinta'], ['Mei', ''], ['Sakura', 'bunga sakura'], ['Rin', '']], laki: [['Ren', 'teratai'], ['Kaito', 'laut'], ['Haru', 'musim semi'], ['Sora', 'langit'], ['Daiki', 'cahaya besar'], ['Yuto', '']], belakang: ['Tanaka', 'Sato', 'Watanabe', 'Nakamura', 'Kobayashi', 'Ito'] },
  fantasi: { perempuan: [['Elowen', ''], ['Seraphine', ''], ['Lyra', 'kecapi bintang'], ['Aurelia', 'emas'], ['Mira', ''], ['Thalassa', 'laut']], laki: [['Kael', ''], ['Dorian', ''], ['Cassian', ''], ['Rowan', 'pohon rowan'], ['Aldric', ''], ['Fenris', 'serigala']], belakang: ['Moonveil', 'Thornwood', 'Ashborne', 'Nightingale', 'Stormhart', 'Vale'] },
}
function namaTokoh(input, rng = Math.random) {
  const t = String(input || '').toLowerCase()
  const gender = /perempuan|wanita|cewek|female/.test(t) ? 'perempuan'
    : /laki|pria|cowok|male/.test(t) ? 'laki' : null
  const budaya = Object.keys(NAMA).find(k => t.includes(k)) ||
    Object.keys(NAMA)[Math.floor(rng() * Object.keys(NAMA).length)]
  const n = Math.min(20, Math.max(1, parseInt((t.match(/\d+/) || [10])[0], 10) || 10))
  const bank = NAMA[budaya]
  const pick = (arr) => arr[Math.floor(rng() * arr.length)]
  const hasil = new Set()
  let guard = 0
  while (hasil.size < n && guard++ < 200) {
    const g = gender || (rng() < 0.5 ? 'perempuan' : 'laki')
    const [depan, arti] = pick(bank[g])
    hasil.add(`${depan} ${pick(bank.belakang)}${arti ? ` — _${arti}_` : ''} (${g === 'laki' ? 'laki-laki' : 'perempuan'})`)
  }
  return card('Generator Nama Tokoh', [
    row('Nuansa', cap(budaya)), row('Jumlah', hasil.size), '',
    ...[...hasil].map((h, i) => `*${i + 1}.* ${h}`), '',
    'Mau nuansa lain? `.tool nama-tokoh laki-laki jepang 5`',
    '_Pilihan: jawa · sunda · melayu · arab · eropa · jepang · fantasi_',
  ].join('\n'), '✍️')
}

// ---------- lokal: cek-kemiripan ----------
export function similarity(a, b) {
  const wa = wordsOf(a).filter(w => !STOP.has(w)), wb = wordsOf(b).filter(w => !STOP.has(w))
  const sa = new Set(wa), sb = new Set(wb)
  const inter = [...sa].filter(w => sb.has(w)).length
  const jaccard = sa.size + sb.size - inter ? inter / (sa.size + sb.size - inter) : 0
  const fa = freqOf(wa), fb = freqOf(wb)
  let dot = 0, na = 0, nb = 0
  for (const [w, c] of fa) { na += c * c; dot += c * (fb.get(w) || 0) }
  for (const c of fb.values()) nb += c * c
  const cosine = na && nb ? dot / Math.sqrt(na * nb) : 0
  const grams = (ws, n = 4) => new Set(ws.slice(0, Math.max(0, ws.length - n + 1)).map((_, i) => ws.slice(i, i + n).join(' ')))
  const ga = grams(wordsOf(a)), gb = grams(wordsOf(b))
  const frasa = [...ga].filter(g => gb.has(g))
  return { jaccard, cosine, frasa, kataA: wa.length, kataB: wb.length }
}
function cekKemiripan(input) {
  const parts = String(input || '').split('|').map(s => s.trim())
  if (parts.length !== 2 || parts.some(p => p.length < 20))
    return usage('Cek Kemiripan Teks', '.tool cek-kemiripan <teks A> | <teks B>',
      'Pisahkan dua teks pakai tanda |. Masing-masing minimal 20 karakter.')
  const s = similarity(parts[0], parts[1])
  const skor = Math.round(((s.jaccard + s.cosine) / 2) * 100)
  const verdict = skor >= 70 ? '⚠️ Sangat mirip, periksa lagi orisinalitasnya.'
    : skor >= 40 ? 'Cukup mirip, ada tumpang tindih berarti.'
    : skor >= 15 ? 'Sedikit mirip, wajar buat topik yang sama.'
    : '✓ Berbeda jauh.'
  return card('Cek Kemiripan Teks', [
    row('Kemiripan', `${skor}%`), `   ${bar(skor, 100)}`,
    row('Kata unik sama (Jaccard)', `${Math.round(s.jaccard * 100)}%`),
    row('Distribusi kata (cosine)', `${Math.round(s.cosine * 100)}%`),
    row('Frasa 4 kata yang sama', s.frasa.length), '',
    verdict,
    ...(s.frasa.length ? ['', '*Contoh frasa sama*', ...s.frasa.slice(0, 5).map(f => bullet(`“${f}”`))] : []),
    '', '_Cek lokal dua teks ini saja, bukan cek plagiarisme internet._',
  ].join('\n'), '🔎')
}

// ---------- lokal: konsistensi-tokoh ----------
function konsistensiTokoh(text) {
  const names = namesOf(text)
  const lines = []
  if (!names.size) lines.push('Tidak ketemu nama tokoh (kata berkapital di tengah kalimat).')
  else {
    lines.push('*Tokoh terdeteksi*', ...topOf(names, 10).map(([n, c]) => bullet(`*${n}* — ${c}x disebut`)), '')
    const keys = [...names.keys()]
    const varian = []
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++)
      if (editDistance(keys[i].toLowerCase(), keys[j].toLowerCase()) <= 2 &&
          keys[i].toLowerCase() !== keys[j].toLowerCase())
        varian.push(`*${keys[i]}* vs *${keys[j]}* — ejaan mirip, tokoh sama atau beda?`)
    lines.push(varian.length ? '*⚠️ Varian nama mirip*' : '✓ Tidak ada varian ejaan nama yang mirip.',
      ...varian.map(bullet), '')
  }
  const umur = [...String(text).matchAll(/([A-ZÀ-Þ][\p{L}'-]{2,})[^.!?]{0,40}?(\d{1,3})\s*tahun/gu)]
    .map(m => `${m[1]}: ${m[2]} tahun`)
  if (umur.length) lines.push('*Umur disebut*', ...[...new Set(umur)].slice(0, 8).map(bullet), '')
  const waktu = wordsOf(text).filter(w => ['kemarin', 'besok', 'lusa', 'semalam', 'tadi', 'nanti', 'dahulu', 'dulu', 'sekarang', 'kemudian', 'akhirnya', 'sebelumnya', 'sesudahnya'].includes(w))
  lines.push(row('Penanda waktu', waktu.length),
    ...(waktu.length ? [bullet([...new Set(waktu)].join(' · '))] : []), '',
    '_Cek lokal: nama, varian ejaan, umur, penanda waktu._')
  return card('Konsistensi Tokoh & Timeline', lines.join('\n'), '✍️')
}

// ---------- lokal: plot-hole ----------
function plotHole(text) {
  const w = wordsOf(text), f = freqOf(w)
  const sinyal = []
  const janji = ['berjanji', 'janji', 'rahasia', 'misteri', 'kutukan', 'ramalan', 'sumpah', 'hutang', 'utang']
    .filter(k => f.get(k) === 1)
  if (janji.length) sinyal.push(`Disebut sekali lalu hilang: *${janji.join(', ')}* — janji cerita yang belum dibayar?`)
  const benda = ['kunci', 'surat', 'peta', 'pedang', 'cincin', 'kalung', 'buku', 'kotak', 'foto', 'pisau']
    .filter(k => f.get(k) === 1)
  if (benda.length) sinyal.push(`Benda disebut sekali: *${benda.join(', ')}* — Chekhov gun yang tidak ditembakkan?`)
  const sekali = [...namesOf(text).entries()].filter(([, c]) => c === 1).map(([n]) => n)
  if (sekali.length) sinyal.push(`Tokoh muncul sekali: *${sekali.slice(0, 6).join(', ')}* — perlu, atau bisa dipotong?`)
  const tiba = f.get('tiba-tiba') || 0
  if (tiba >= 3) sinyal.push(`*tiba-tiba* ${tiba}x — kejadian tanpa sebab yang disiapkan?`)
  if (/tidak pernah/.test(text.toLowerCase()) && /\bpernah\b/.test(text.toLowerCase().replace(/tidak pernah/g, '')))
    sinyal.push('Ada *tidak pernah* dan *pernah* — cek kontradiksi riwayat tokoh.')
  const tanya = (String(text).match(/\?/g) || []).length
  if (tanya >= 3) sinyal.push(`${tanya} pertanyaan di teks — pastikan yang penting terjawab, bukan menggantung semua.`)
  const akhir = sentencesOf(text).slice(-2).join(' ').toLowerCase()
  if (/tiba-tiba|ternyata|rahasia/.test(akhir)) sinyal.push('Akhir teks membuka hal baru (tiba-tiba/ternyata/rahasia) — cliffhanger disengaja, atau resolusi kepotong?')
  const skor = Math.max(0, 100 - sinyal.length * 15)
  return card('Cek Plot Hole', [
    row('Skor kerapian sebab-akibat (lokal)', `${skor}/100`), `   ${bar(skor, 100)}`, '',
    ...(sinyal.length ? ['*Sinyal menggantung*', ...sinyal.map(bullet)]
      : ['✓ Tidak ketemu sinyal menggantung yang jelas.']),
    '', '_Heuristik lokal, bukan pembaca beta. Tetap cek logika ceritamu sendiri._',
  ].join('\n'), '✍️')
}

// ---------- lokal: show-dont-tell ----------
const EMOSI = ['sedih', 'marah', 'takut', 'senang', 'gembira', 'gugup', 'cemas', 'kesal', 'bahagia', 'kecewa', 'malu', 'bangga', 'bingung', 'lelah', 'sakit', 'lapar', 'haus', 'dingin', 'panas', 'cinta', 'benci', 'rindu']
const LEMAH = ['sangat', 'benar-benar', 'terasa', 'merasa', 'adalah', 'merupakan', 'begitu', 'amat', 'sekali', 'tampaknya', 'sepertinya']
function showDontTell(text) {
  const w = wordsOf(text), f = freqOf(w)
  const emosi = EMOSI.filter(e => f.has(e)).map(e => [e, f.get(e)])
  const lemah = LEMAH.filter(e => f.has(e)).map(e => [e, f.get(e)])
  const pasif = w.filter(x => /^di[a-z]{3,}$/.test(x) && !['dia', 'diam', 'diri', 'dinding', 'dinas', 'diskusi'].includes(x)).length
  const dialog = dialoguesOf(text)
  const kalimat = sentencesOf(text)
  const rataKalimat = kalimat.length ? Math.round(w.length / kalimat.length) : 0
  const rataSuku = w.length ? (w.reduce((a, x) => a + syllables(x), 0) / w.length).toFixed(1) : 0
  const tell = emosi.reduce((a, [, c]) => a + c, 0) + lemah.reduce((a, [, c]) => a + c, 0)
  const skor = Math.max(0, 100 - Math.round((tell / Math.max(1, w.length)) * 600) - Math.max(0, pasif - 3) * 3)
  return card("Show Don't Tell", [
    row('Skor show (lokal)', `${skor}/100`), `   ${bar(skor, 100)}`,
    row('Kata emosi dilabeli', emosi.reduce((a, [, c]) => a + c, 0)),
    row('Kata lemah/penguat', lemah.reduce((a, [, c]) => a + c, 0)),
    row('Kata pasif di-', pasif),
    row('Dialog', `${dialog.length} baris`),
    row('Rata-rata kalimat', `${rataKalimat} kata`),
    row('Rata-rata suku kata', rataSuku), '',
    ...(emosi.length ? [`*Emosi yang disebut, bukan ditunjukkan:* ${emosi.map(([e, c]) => `${e} (${c}x)`).join(', ')}`] : []),
    ...(lemah.length ? [`*Kata lemah:* ${lemah.map(([e, c]) => `${e} (${c}x)`).join(', ')}`] : []),
    '', '💡 Ganti label emosi jadi aksi/detail indra:',
    '_“Dia sedih” → “Ia menatap foto itu lama, lalu melipatnya pelan-pelan.”_',
  ].join('\n'), '✍️')
}

// ---------- lokal: cek-pov ----------
function cekPov(text) {
  const paras = paragraphsOf(text)
  const hitung = (ws) => paras.map(p => wordsOf(p).filter(w => ws.includes(w)).length)
  const aku = hitung(['aku', 'saya', 'ku', 'kepadaku', 'diriku'])
  const kamu = hitung(['kamu', 'anda', 'kau', 'engkau'])
  const dia = hitung(['dia', 'ia', 'mereka', 'beliau'])
  const total = (a) => a.reduce((x, y) => x + y, 0)
  const [ta, tk, td] = [total(aku), total(kamu), total(dia)]
  const dominan = ta >= tk && ta >= td && ta > 0 ? 'Orang pertama (aku/saya)'
    : tk > ta && tk >= td ? 'Orang kedua (kamu/anda)'
    : td > 0 ? 'Orang ketiga (dia/ia)' : 'Tidak terdeteksi kata ganti dominan'
  let lompat = 0
  paras.forEach((_, i) => { if (aku[i] > 0 && dia[i] > 2) lompat++ })
  return card('Cek POV', [
    row('POV dominan', dominan),
    row('aku/saya', ta), row('kamu/anda', tk), row('dia/ia/mereka', td),
    row('Paragraf', paras.length), '',
    lompat ? `⚠️ ${lompat} paragraf campur aku + dia banyak — cek lompat kepala (head-hopping).`
      : '✓ Tidak ketemu campuran POV yang mencolok antarparagraf.',
    '', '_Cek lokal dari kata ganti. POV orang ketiga terbatas tetap perlu dibaca manual._',
  ].join('\n'), '✍️')
}

// ---------- lokal: tata-bahasa ----------
const IMBUHAN = [
  [/^memper(.+?)(kan|i)?$/, 'memper- … -kan/-i (kausatif)'],
  [/^diper(.+?)(kan|i)?$/, 'diper- … -kan/-i (pasif kausatif)'],
  [/^meng(.+?)(kan|i)?$/, 'meng- (aktif transitif)'],
  [/^meny(.+?)(kan|i)?$/, 'meny- (aktif, dasar berawal s)'],
  [/^mem(.+?)(kan|i)?$/, 'mem- (aktif, dasar berawal p/b/f)'],
  [/^men(.+?)(kan|i)?$/, 'men- (aktif, dasar berawal t/d)'],
  [/^me(.+?)(kan|i)?$/, 'me- (aktif)'],
  [/^di(.+?)(kan|i)?$/, 'di- (pasif)'],
  [/^ber(.+?)(an)?$/, 'ber- (keadaan/aktivitas)'],
  [/^ter(.+?)(kan)?$/, 'ter- (paling/tidak sengaja/keadaan)'],
  [/^peng(.+?)(an)?$/, 'peng- … -an (pelaku/proses)'],
  [/^pen(.+?)(an)?$/, 'pen- … -an (pelaku/proses)'],
  [/^pem(.+?)(an)?$/, 'pem- … -an (pelaku/proses)'],
  [/^pe(.+?)(an)?$/, 'pe- … -an (pelaku/proses)'],
  [/^ke(.+?)an$/, 'ke- … -an (keadaan/abstrak)'],
  [/^per(.+?)an$/, 'per- … -an (proses/tempat)'],
  [/^se(.+?)nya$/, 'se- … -nya (setelah/sesudah)'],
  [/^(.+?)nya$/, '-nya (kepunyaan/penegas)'],
  [/^(.+?)kan$/, '-kan (kausatif/benefaktif)'],
  [/^(.+?)lah$/, '-lah (penegas perintah)'],
]
export function bedahImbuhan(kata) {
  const w = String(kata || '').toLowerCase().replace(/[^a-zà-ÿ-]/g, '')
  for (const [re, label] of IMBUHAN) {
    const m = w.match(re)
    if (m && m[1] && m[1].length >= 3) return { kata: w, imbuhan: label, dasar: m[1] }
  }
  return { kata: w, imbuhan: 'tanpa imbuhan terdeteksi (kata dasar?)', dasar: w }
}
function tataBahasa(input) {
  const toks = wordsOf(input).slice(0, 12)
  if (!toks.length) return needText('tata-bahasa', 2)
  const lines = toks.map(t => {
    const b = bedahImbuhan(t)
    return bullet(`*${b.kata}* — ${b.imbuhan} · dasar dugaan: *${b.dasar}*`)
  })
  return card('Tata Bahasa & Imbuhan', [
    ...lines, '',
    '_Bedah imbuhan lokal (dugaan pola), bukan KBBI. Cek kata dasarnya di `.kamus <kata>`._',
  ].join('\n'), '🔤')
}

// ---------- lokal: struktur-kalimat ----------
const VERBA = new Set(('adalah merupakan menjadi pergi datang duduk berdiri berjalan berlari membaca menulis makan minum tidur bangun bekerja belajar bermain berkata bertanya menjawab melihat mendengar mengambil memberi membuat membuka menutup memukul mengejar menangis tertawa tersenyum berpikir merasa ingin tahu suka cinta benci rindu menunggu mencari menemukan kehilangan pulang tiba tinggal hidup mati lahir menikah berjanji berharap mencoba mulai selesai').split(' '))
const KET_AWAL = ['di', 'ke', 'dari', 'pada', 'ketika', 'saat', 'karena', 'dengan', 'untuk', 'sebelum', 'sesudah', 'setelah', 'kemarin', 'besok', 'tadi', 'nanti', 'pagi', 'malam', 'sore']
function strukturKalimat(text) {
  const kalimat = sentencesOf(text).slice(0, 5)
  if (!kalimat.length) return needText('struktur-kalimat', 5)
  const blok = kalimat.map((s, i) => {
    const toks = s.replace(/[.!?…]+$/, '').split(/\s+/)
    const vi = toks.findIndex(t => VERBA.has(t.toLowerCase().replace(/[^a-zà-ÿ-]/g, '')) ||
      /^(me|ber|di|ter)[a-z]{3,}$/i.test(t))
    if (vi < 0) return item(i + 1, s.slice(0, 90), '⚠️ tidak ketemu predikat (kata kerja) — kalimat belum lengkap?')
    const subjek = toks.slice(0, vi).join(' ') || '(tersembunyi)'
    const sisa = toks.slice(vi + 1)
    const ki = sisa.findIndex(t => KET_AWAL.includes(t.toLowerCase().replace(/[^a-zà-ÿ-]/g, '')))
    const objek = (ki < 0 ? sisa : sisa.slice(0, ki)).join(' ')
    const ket = ki < 0 ? '' : sisa.slice(ki).join(' ')
    const pasif = /^di/i.test(toks[vi]) ? ' · pasif' : ''
    return item(i + 1, s.slice(0, 90), '',
      [bullet(`S: *${subjek}*`), bullet(`P: *${toks[vi]}*${pasif}`),
       ...(objek ? [bullet(`O: *${objek}*`)] : []),
       ...(ket ? [bullet(`K: *${ket}*`)] : [])].join('\n'))
  })
  return `${head('🔤', 'Struktur Kalimat SPOK', 'Tanda S-P-O-K dugaan lokal')}\n\n${blok.join('\n\n')}${footer('Heuristik lokal. Kalimat majemuk tetap perlu dibedah manual.')}`
}

// ---------- lokal: puisi ----------
function puisi(input) {
  const baris = String(input || '').split(/\s*\/\s*|\n/).map(s => s.trim()).filter(Boolean)
  if (baris.length < 2) return usage('Puisi, Pantun & Haiku',
    '.tool puisi <baris 1> / <baris 2> / <baris 3> / <baris 4>',
    'Pisahkan baris pakai tanda / (atau kirim multi-baris).')
  const suku = baris.map(b => wordsOf(b).reduce((a, w) => a + syllables(w), 0))
  const akhir = baris.map(b => { const w = wordsOf(b).at(-1) || ''; return w.slice(-3) })
  const polaMap = new Map(); let huruf = 0
  const pola = akhir.map(a => {
    const kunci = [...polaMap.keys()].find(k => k.slice(-2) === a.slice(-2))
    if (kunci) return polaMap.get(kunci)
    const h = 'ABCDEFGH'[huruf++]; polaMap.set(a, h); return h
  }).join('')
  const jenis = baris.length === 3 && suku.join('-') === '5-7-5' ? '✓ Haiku 5-7-5 pas!'
    : baris.length === 3 ? `Haiku? Pola suku katamu ${suku.join('-')}, target 5-7-5.`
    : baris.length === 4 && pola === 'ABAB' ? '✓ Pantun a-b-a-b pas!'
    : baris.length === 4 ? `Empat baris, pola rima ${pola.toLowerCase()} (pantun ideal a-b-a-b, sampiran 2 baris + isi 2 baris).`
    : `${baris.length} baris, pola rima ${pola.toLowerCase()}.`
  return card('Puisi, Pantun & Haiku', [
    ...baris.map((b, i) => bullet(`*${suku[i]} suku kata* · akhir “${akhir[i]}” — ${b}`)), '',
    row('Pola rima', pola.toLowerCase()), row('Pola suku kata', suku.join('-')), '',
    jenis,
  ].join('\n'), '📖')
}

// ---------- lokal: pacing-cliffhanger ----------
function pacing(text) {
  const w = wordsOf(text), paras = paragraphsOf(text), kalimat = sentencesOf(text)
  const dialog = dialoguesOf(text)
  const aksi = w.filter(x => /^(me|ber)[a-z]{3,}$/.test(x)).length
  const rataPara = paras.length ? Math.round(w.length / paras.length) : 0
  const rataKal = kalimat.length ? Math.round(w.length / kalimat.length) : 0
  const tempo = rataKal <= 8 && rataPara <= 60 ? 'Cepat — kalimat & paragraf pendek, enak buat adegan tegang.'
    : rataKal >= 20 || rataPara >= 150 ? 'Lambat — kalimat/paragraf panjang, rawan pembaca lelah di tengah.'
    : 'Sedang — seimbang buat narasi umum.'
  const akhir = sentencesOf(text).slice(-3).join(' ').toLowerCase()
  let cliff = 0
  if (/\?/.test(akhir)) cliff += 30
  if (/tiba-tiba|ternyata|mendadak/.test(akhir)) cliff += 30
  if (/rahasia|misteri|belum tahu|tidak tahu/.test(akhir)) cliff += 20
  if (/berjanji|besok|nanti malam|sebelum fajar/.test(akhir)) cliff += 20
  if (/\.\.\.|—$/.test(String(text).trim())) cliff += 10
  cliff = Math.min(100, cliff)
  return card('Pacing & Cliffhanger', [
    row('Kata', w.length), row('Paragraf', paras.length),
    row('Rata-rata paragraf', `${rataPara} kata`),
    row('Rata-rata kalimat', `${rataKal} kata`),
    row('Dialog', `${dialog.length} baris`),
    row('Kata kerja aksi', aksi), '',
    `*Tempo:* ${tempo}`, '',
    row('Kekuatan cliffhanger akhir', `${cliff}/100`), `   ${bar(cliff, 100)}`,
    cliff >= 50 ? 'Akhirnya menggantung, pembaca terdorong lanjut.'
      : 'Akhirnya terasa tuntas. Buat cliffhanger: tutup dengan pertanyaan, kejutan, atau janji yang belum dibayar.',
  ].join('\n'), '✍️')
}

// ---------- lokal: suara-tokoh-dialog ----------
const TAG_VARIASI = ['berbisik', 'gumamnya', 'serunya', 'sahutnya', 'timpalnya', 'akuinya', 'bantahnya', 'desisnya', 'keluhnya', 'cetusnya']
function suaraTokoh(text) {
  const dialog = dialoguesOf(text)
  if (!dialog.length) return usage('Suara Tokoh & Dialog Tag',
    '.tool suara-tokoh-dialog <teks berisi dialog>',
    'Dialognya pakai tanda petik, contoh: “Aku pergi,” kata Rina.')
  const perTokoh = new Map(), tags = new Map()
  for (const d of dialog) {
    const who = d.who && /^[A-Z]/.test(d.who) ? d.who : '(tanpa nama)'
    const cur = perTokoh.get(who) || { n: 0, kata: 0, contoh: d.text }
    cur.n++; cur.kata += wordsOf(d.text).length; perTokoh.set(who, cur)
    if (d.tag) tags.set(d.tag, (tags.get(d.tag) || 0) + 1)
  }
  const lines = ['*Profil suara*',
    ...[...perTokoh.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 8).map(([who, s]) =>
      bullet(`*${who}* — ${s.n} dialog · rata-rata ${Math.round(s.kata / s.n)} kata/dialog\n   _“${s.contoh.slice(0, 70)}”_`)), '']
  if (tags.size) lines.push(`*Dialog tag terpakai:* ${[...tags.entries()].map(([t, c]) => `${t} (${c}x)`).join(', ')}`)
  const berkata = tags.get('berkata') || tags.get('kata') || 0
  if (berkata >= 3) lines.push(`⚠️ Tag “kata/berkata” ${berkata}x. Variasi: ${TAG_VARIASI.slice(0, 6).join(', ')} — atau ganti aksi tokoh.`)
  lines.push('', '_Cek lokal dari dialog bertanda petik + tag sesudahnya._')
  return card('Suara Tokoh & Dialog Tag', lines.join('\n'), '✍️')
}

// ---------- lokal: linimasa-sastra (bank lokal) ----------
const LINIMASA = [
  [1596, 'William Shakespeare menulis Romeo and Juliet', 'Inggris'],
  [1605, 'Miguel de Cervantes menerbitkan Don Quixote', 'Spanyol'],
  [1813, 'Jane Austen menerbitkan Pride and Prejudice', 'Inggris'],
  [1847, 'Charlotte Brontë menerbitkan Jane Eyre', 'Inggris'],
  [1850, 'Nathaniel Hawthorne menerbitkan The Scarlet Letter', 'Amerika'],
  [1860, 'Multatuli menerbitkan Max Havelaar', 'Hindia Belanda'],
  [1879, 'Surat-surat Kartini mulai ditulis (terbit 1911 sebagai Habis Gelap Terbitlah Terang)', 'Indonesia'],
  [1880, 'Raja Ali Haji menulis Gurindam Dua Belas (ditulis 1847, terbit 1880-an)', 'Indonesia'],
  [1920, 'Balai Pustaka berdiri, penerbit sastra Melayu/Indonesia', 'Indonesia'],
  [1922, 'Marah Rusli menerbitkan Sitti Nurbaya', 'Indonesia'],
  [1928, 'Sumpah Pemuda mengukuhkan bahasa Indonesia', 'Indonesia'],
  [1933, 'Majalah Pujangga Baru terbit (Sutan Takdir Alisjahbana dkk.)', 'Indonesia'],
  [1936, 'Armijn Pane menerbitkan Belenggu', 'Indonesia'],
  [1945, 'Chairil Anwar menulis puisi-puisi Angkatan 45, termasuk Aku', 'Indonesia'],
  [1949, 'Chairil Anwar wafat di Jakarta', 'Indonesia'],
  [1962, 'Pramoedya Ananta Toer menulis karya-karya awal Tetralogi Buru di pengasingan (terbit 1980-an)', 'Indonesia'],
  [1966, 'Majalah Horison terbit, tonggak sastra Indonesia modern', 'Indonesia'],
  [1980, 'Bumi Manusia terbit, awal Tetralogi Buru Pramoedya', 'Indonesia'],
  [1998, 'Reformasi membuka ruang sastra dan pers Indonesia', 'Indonesia'],
  [2000, 'Ayu Utami dan Saman (1998) menandai sastra pasca-Reformasi', 'Indonesia'],
  [2011, 'Eka Kurniawan mulai dikenal luas lewat Cantik Itu Luka (terbit 2002)', 'Indonesia'],
]
function linimasa(input) {
  const q = String(input || '').trim().toLowerCase()
  let rows = LINIMASA
  if (/^\d{3,4}$/.test(q)) {
    const y = parseInt(q, 10)
    rows = LINIMASA.filter(([t]) => Math.abs(t - y) <= 30)
    if (!rows.length) rows = [...LINIMASA].sort((a, b) => Math.abs(a[0] - y) - Math.abs(b[0] - y)).slice(0, 5)
  } else if (q) rows = LINIMASA.filter(([, e, asal]) => `${e} ${asal}`.toLowerCase().includes(q))
  if (!rows.length) return card('Linimasa Sastra',
    `Belum ada peristiwa cocok “${input}” di bank lokal.\nCoba tahun (mis. 1920) atau nama (mis. chairil).`, '📖')
  return `${head('📖', 'Linimasa Sastra', q ? `Hasil untuk “${input}”` : 'Peristiwa sastra Indonesia & dunia')}\n\n` +
    rows.map(([t, e, asal], i) => item(i + 1, `${t}`, asal, e)).join('\n\n') +
    footer('Bank lokal AKSPEN · coba `.tool linimasa-sastra chairil`')
}

// ---------- lokal: false-friends / phrasal / irregular (bank lokal) ----------
const FALSE_FRIENDS = [
  ['actually', 'sebenarnya (bukan: saat ini)'], ['eventually', 'akhirnya (bukan: mungkin)'],
  ['library', 'perpustakaan (bukan: toko buku)'], ['sensible', 'masuk akal (bukan: sensitif)'],
  ['sensitive', 'peka/sensitif (bukan: masuk akal)'], ['pretend', 'berpura-pura (bukan: menuntut)'],
  ['assist', 'membantu (bukan: menghadiri)'], ['attend', 'menghadiri (bukan: memperhatikan)'],
  ['comprehensive', 'menyeluruh (bukan: bisa dipahami)'], ['fabric', 'kain (bukan: pabrik)'],
  ['lecture', 'kuliah/ceramah (bukan: bacaan)'], ['novel', 'novel / baru (bukan: berita)'],
  ['parents', 'orang tua (bukan: kerabat)'], ['relatives', 'kerabat (bukan: relatif saja)'],
  ['sympathetic', 'penuh simpati (bukan: simpatik/menarik)'], ['terrific', 'luar biasa bagus (bukan: mengerikan)'],
]
const PHRASAL = [
  ['give up', 'menyerah'], ['look after', 'merawat/menjaga'], ['put off', 'menunda'],
  ['run into', 'bertemu tak sengaja'], ['take off', 'lepas landas / melepas'],
  ['bring up', 'mengangkat topik / membesarkan anak'], ['come up with', 'menemukan ide'],
  ['get over', 'pulih dari'], ['look forward to', 'menantikan'], ['turn down', 'menolak / mengecilkan volume'],
  ['break down', 'rusak / runtuh menangis'], ['carry on', 'melanjutkan'],
]
const IRREGULAR = [
  ['go', 'went', 'gone', 'pergi'], ['write', 'wrote', 'written', 'menulis'],
  ['read', 'read', 'read', 'membaca'], ['speak', 'spoke', 'spoken', 'berbicara'],
  ['take', 'took', 'taken', 'mengambil'], ['see', 'saw', 'seen', 'melihat'],
  ['come', 'came', 'come', 'datang'], ['give', 'gave', 'given', 'memberi'],
  ['think', 'thought', 'thought', 'berpikir'], ['bring', 'brought', 'brought', 'membawa'],
  ['teach', 'taught', 'taught', 'mengajar'], ['catch', 'caught', 'caught', 'menangkap'],
  ['begin', 'began', 'begun', 'memulai'], ['choose', 'chose', 'chosen', 'memilih'],
  ['forget', 'forgot', 'forgotten', 'lupa'], ['understand', 'understood', 'understood', 'memahami'],
]
function falseFriends(input) {
  const q = String(input || '').trim().toLowerCase()
  const blok = (judul, rows) => [`*${judul}*`, ...rows.map(bullet), '']
  if (!q) return card('False Friends & Phrasal Verbs', [
    ...blok('False friends (jebakan)', FALSE_FRIENDS.slice(0, 6).map(([a, b]) => `*${a}* — ${b}`)),
    ...blok('Phrasal verbs', PHRASAL.slice(0, 6).map(([a, b]) => `*${a}* — ${b}`)),
    ...blok('Irregular verbs', IRREGULAR.slice(0, 6).map(([a, b, c, d]) => `*${a} – ${b} – ${c}* — ${d}`)),
    'Cari kata: `.tool false-friends-phrasal-irregular actually`',
    'Kategori: `... phrasal` · `... irregular` · `... false`',
  ].join('\n'), '🔤')
  if (q === 'phrasal') return card('Phrasal Verbs', PHRASAL.map(([a, b]) => bullet(`*${a}* — ${b}`)).join('\n'), '🔤')
  if (q === 'irregular') return card('Irregular Verbs', IRREGULAR.map(([a, b, c, d]) => bullet(`*${a} – ${b} – ${c}* — ${d}`)).join('\n'), '🔤')
  if (q === 'false' || q === 'false-friends') return card('False Friends', FALSE_FRIENDS.map(([a, b]) => bullet(`*${a}* — ${b}`)).join('\n'), '🔤')
  const hits = [
    ...FALSE_FRIENDS.filter(([a]) => a.includes(q)).map(([a, b]) => bullet(`*${a}* (false friend) — ${b}`)),
    ...PHRASAL.filter(([a]) => a.includes(q)).map(([a, b]) => bullet(`*${a}* (phrasal) — ${b}`)),
    ...IRREGULAR.filter(([a, b, c]) => [a, b, c].some(x => x.includes(q)))
      .map(([a, b, c, d]) => bullet(`*${a} – ${b} – ${c}* (irregular) — ${d}`)),
  ]
  return card('False Friends & Phrasal Verbs', hits.length ? hits.join('\n')
    : `“${input}” belum ada di bank lokal.\nCoba kategori: phrasal · irregular · false`, '🔤')
}

// ---------- lokal: bank-kutipan (domain publik) ----------
const KUTIPAN = [
  ['Habis gelap terbitlah terang.', 'R.A. Kartini', 'perjuangan perempuan harapan'],
  ['Aku ini binatang jalang, dari kumpulannya terbuang.', 'Chairil Anwar, Aku (1943)', 'perjuangan diri merdeka'],
  ['Sekali berarti, sudah itu mati.', 'Chairil Anwar, Diponegoro (1943)', 'perjuangan hidup berarti'],
  ['Kami yang kini terbaring antara Krawang-Bekasi, tidak bisa teriak Merdeka dan angkat senjata lagi.', 'Chairil Anwar, Krawang-Bekasi (1948)', 'perjuangan pahlawan'],
  ['Barang siapa mengenal yang empat, maka ia orang yang ma’rifat.', 'Raja Ali Haji, Gurindam Dua Belas', 'agama nasihat hidup'],
  ['Jika hendak mengenal orang yang berbangsa, lihat kepada budi dan bahasa.', 'Raja Ali Haji, Gurindam Dua Belas', 'budi bahasa bangsa'],
  ['To be, or not to be, that is the question. (Hidup atau mati, itulah pertanyaannya.)', 'William Shakespeare, Hamlet', 'hidup mati pilihan'],
  ['All the world’s a stage. (Seluruh dunia adalah panggung.)', 'William Shakespeare, As You Like It', 'hidup dunia peran'],
  ['It is a truth universally acknowledged... (Sebuah kebenaran yang diakui semua orang...)', 'Jane Austen, Pride and Prejudice (1813)', 'cinta masyarakat'],
  ['Call me Ishmael. (Panggil aku Ishmael.)', 'Herman Melville, Moby-Dick (1851)', 'laut perjalanan'],
  ['It was the best of times, it was the worst of times. (Itu masa terbaik, itu masa terburuk.)', 'Charles Dickens, A Tale of Two Cities (1859)', 'zaman sejarah'],
  ['Saya tidak tahu apakah saya akan menang, tetapi saya tahu saya tidak akan menyerah.', 'Multatuli, Max Havelaar (1860, parafrase)', 'perjuangan keadilan'],
]
function bankKutipan(input, rng = Math.random) {
  const q = String(input || '').trim().toLowerCase()
  let rows = q ? KUTIPAN.filter(([t, a, tema]) => `${t} ${a} ${tema}`.toLowerCase().includes(q)) : []
  if (!rows.length && !q) {
    rows = [...KUTIPAN].sort(() => rng() - 0.5).slice(0, 3)
  }
  if (!rows.length) return card('Bank Kutipan',
    `Belum ada kutipan cocok “${input}”.\nCoba tema: perjuangan · hidup · cinta · bahasa`, '📖')
  return `${head('📖', 'Bank Kutipan', 'Domain publik, siap salin')}\n\n` +
    rows.slice(0, 5).map(([t, a], i) => item(i + 1, `“${t}”`, `— ${a}`)).join('\n\n') +
    footer('Cari tema: `.tool bank-kutipan perjuangan`')
}

// ---------- entries dibedakan per slug ----------
export function parseDetail(detail) {
  const out = {}
  for (const part of String(detail || '').split(';')) {
    const i = part.indexOf(':')
    if (i > 0) out[part.slice(0, i).trim().toLowerCase()] = part.slice(i + 1).trim()
  }
  return out
}
const potong = (s, n = 220) => String(s || '').slice(0, n)

// Tesaurus/contoh/etimologi/konkordansi dulu tampil sama persis
// kayak kamus biasa; sekarang fokusnya dibedakan dari field
// entries yang sama (sinonim di detail, example, karya contoh).
export function formatDifferentiatedEntries(slug, q, results) {
  const name = WEB_TOOLS[slug]?.name ||
    { tesaurus: 'Tesaurus', 'contoh-kalimat': 'Contoh Kalimat', 'etimologi-keluarga-kata': 'Etimologi & Keluarga Kata' }[slug] || slug
  if (!results.length) return card(name,
    `“${q}” belum ditemukan.\nCoba ejaan lain, atau jelajahi tools di web AKSPEN.`, '🔎')
  let body
  if (slug === 'tesaurus') {
    body = results.map((r, i) => {
      const d = parseDetail(r.detail)
      return item(i + 1, r.term, potong(r.meaning, 140), [
        d.sinonim && `🟢 *Sinonim:* ${d.sinonim}`,
        d.antonim && `🔴 *Antonim:* ${d.antonim}`,
        !d.sinonim && !d.antonim && '_Sinonim/antonim belum tercatat buat kata ini._',
      ].filter(Boolean).join('\n'))
    }).join('\n\n')
  } else if (slug === 'contoh-kalimat') {
    const urut = [...results].sort((a, b) => (b.example ? 1 : 0) - (a.example ? 1 : 0))
    body = urut.map((r, i) => item(i + 1, r.term, potong(r.meaning, 120),
      r.example ? `💬 “${potong(r.example)}”` : '_Contoh kalimat belum tercatat._')).join('\n\n')
  } else if (slug === 'etimologi-keluarga-kata') {
    const keluarga = results.slice(1).map(r => r.term)
    body = results.map((r, i) => {
      const d = parseDetail(r.detail)
      const asal = [d.kategori && `Kategori: ${d.kategori}`, d.bahasa && `Bahasa: ${d.bahasa}`,
        d.asal && `Asal: ${d.asal}`, d.serapan && `Serapan: ${d.serapan}`,
        d['kelas kata'] && `Kelas kata: ${d['kelas kata']}`].filter(Boolean)
      return item(i + 1, r.term, potong(r.meaning, 160),
        [...asal.map(bullet), ...(i === 0 && keluarga.length
          ? [`👨‍👩‍👧 *Keluarga kata:* ${keluarga.join(', ')}`] : [])].join('\n'))
    }).join('\n\n')
  } else if (slug === 'konkordansi-klasik') {
    body = results.map((r, i) => {
      const d = parseDetail(r.detail)
      return item(i + 1, r.term, potong(r.meaning, 140), [
        d['kemunculan korpus klasik'] && bullet(`Kemunculan korpus klasik: *${d['kemunculan korpus klasik']}*`),
        d['karya contoh'] && bullet(`Karya contoh: *${d['karya contoh']}*`),
        r.example && `💬 “${potong(r.example)}”`,
      ].filter(Boolean).join('\n'))
    }).join('\n\n')
  } else {
    body = results.map((r, i) => item(i + 1, r.term, '', potong(r.meaning))).join('\n\n')
  }
  return `${head('🔎', `${name} AKSPEN`, `Hasil untuk “${q}”`)}\n\n${body}${footer('Sumber: Tools AKSPEN RUSA')}`
}
export const DIFFERENTIATED_SLUGS = new Set(
  ['tesaurus', 'contoh-kalimat', 'etimologi-keluarga-kata', 'konkordansi-klasik'])

// ---------- entries: perpustakaan-klasik ----------
const KATALOG_KLASIK = [
  ['Habis Gelap Terbitlah Terang', 'R.A. Kartini', 1911],
  ['Sitti Nurbaya', 'Marah Rusli', 1922],
  ['Gurindam Dua Belas', 'Raja Ali Haji', 1847],
  ['Max Havelaar', 'Multatuli', 1860],
  ['Belenggu', 'Armijn Pane', 1940],
  ['Pride and Prejudice', 'Jane Austen', 1813],
  ['Jane Eyre', 'Charlotte Brontë', 1847],
  ['Moby-Dick', 'Herman Melville', 1851],
  ['A Tale of Two Cities', 'Charles Dickens', 1859],
  ['Don Quixote', 'Miguel de Cervantes', 1605],
]
async function perpustakaanKlasik(input, search) {
  const q = String(input || '').trim()
  const lokal = q ? KATALOG_KLASIK.filter(([t, a]) => `${t} ${a}`.toLowerCase().includes(q.toLowerCase()))
    : KATALOG_KLASIK
  const lines = lokal.map(([t, a, y], i) => item(i + 1, t, `${a} · ${y} · domain publik`))
  let extra = ''
  if (q) {
    const results = await search('kosakata', q, 5).catch(() => [])
    const karya = [...new Set(results.map(r => parseDetail(r.detail)['karya contoh']).filter(Boolean))]
    if (karya.length) extra = `\n\n*Karya klasik yang memuat “${q}”*\n${karya.map(k => bullet(k)).join('\n')}`
    if (!lokal.length && !karya.length)
      return card('Perpustakaan Klasik', `Belum ketemu karya cocok “${q}”.\nKetik tanpa kata buat katalognya: \`.tool perpustakaan-klasik\``, '📖')
  }
  return `${head('📖', 'Perpustakaan Klasik', q ? `Hasil untuk “${q}”` : 'Karya domain publik')}\n\n${lines.join('\n\n')}${extra}${footer(`Baca cuplikan di web: ${AKSPEN_WEB}/tools/perpustakaan-klasik`)}`
}

// ---------- entries: kosakata-bacaan-flashcard ----------
export function extractDifficultWords(text, max = 5) {
  const freq = freqOf(wordsOf(text).filter(w => w.length >= 7 && !STOP.has(w)))
  return topOf(freq, max).map(([w]) => w)
}
async function kosakataBacaan(input, search) {
  const teks = String(input || '').trim()
  if (!teks) return needText('kosakata-bacaan-flashcard', 10)
  const kata = wordsOf(teks).length <= 2 ? wordsOf(teks) : extractDifficultWords(teks)
  if (!kata.length) return card('Kosakata dari Bacaan',
    'Tidak ketemu kata sulit (7+ huruf) di teks itu. Kirim teks yang lebih panjang ya.', '📚')
  const kartu = []
  for (const k of kata) {
    const r = (await search('kosakata', k, 1).catch(() => []))[0]
    kartu.push(item(kartu.length + 1, `🃏 ${k}`, r ? potong(r.meaning, 160) : 'arti belum tercatat di kamus AKSPEN',
      r?.example ? `_Contoh: ${potong(r.example, 160)}_` : ''))
  }
  return `${head('📚', 'Kosakata dari Bacaan', `${kartu.length} flashcard dari teksmu`)}\n\n${kartu.join('\n\n')}` +
    footer('Hafalkan pakai `.tool flashcard-srs mulai`')
}

// ---------- sesi: tes-cefr ----------
const CEFR_SOAL = [
  ['A1', 'She ___ a student.', ['is', 'are', 'am', 'be'], 0],
  ['A1', 'I have two ___.', ['childs', 'children', 'childes', 'child'], 1],
  ['A2', 'Yesterday we ___ to the market.', ['go', 'goes', 'went', 'gone'], 2],
  ['A2', 'This book is ___ than that one.', ['more interesting', 'interestinger', 'most interesting', 'interestingest'], 0],
  ['B1', 'If it rains tomorrow, we ___ at home.', ['stay', 'will stay', 'stayed', 'would stayed'], 1],
  ['B1', 'The letter ___ yesterday.', ['sent', 'was sent', 'is send', 'sending'], 1],
  ['B2', 'Hardly ___ the door when the phone rang.', ['I had closed', 'had I closed', 'I close', 'did I closes'], 1],
  ['B2', 'She suggested ___ earlier.', ['to leave', 'leave', 'leaving', 'left'], 2],
  ['C1', 'The findings, ___ controversial, were widely cited.', ['despite', 'albeit', 'however', 'moreover'], 1],
  ['C1', 'Were it not for her help, I ___ failed.', ['would have', 'will have', 'had', 'would'], 0],
  ['B1', 'I am looking forward ___ you.', ['to see', 'to seeing', 'see', 'seen'], 1],
  ['A2', 'There isn’t ___ milk left.', ['some', 'any', 'many', 'a'], 1],
]
const CEFR_LEVEL = (skor) => skor >= 10 ? 'C1' : skor >= 8 ? 'B2' : skor >= 6 ? 'B1' : skor >= 4 ? 'A2' : 'A1'
function soalCefr(s) {
  const [level, q, opts] = CEFR_SOAL[s.index]
  return `${head('📝', 'Tes Level CEFR', `Soal ${s.index + 1} dari ${CEFR_SOAL.length} · level soal ${level}`)}\n\n` +
    `${bar(s.index + 1, CEFR_SOAL.length)}\n\n*${q}*\n\n` +
    opts.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n') +
    `\n\n_Jawab: \`.tool tes-cefr a\` (a/b/c/d) · batal: \`.tool tes-cefr batal\`_`
}

// ---------- sesi: flashcard-srs ----------
const DECK_BAWAAN = [
  ['rindu', 'rasa ingin bertemu yang jauh'], ['senja', 'waktu menjelang malam'],
  ['laras', 'selaras, serasi'], ['gurat', 'garis bekas luka/tulisan'],
  ['reluctant', 'enggan (Inggris)'], ['inevitable', 'tak terhindarkan (Inggris)'],
  ['ambang', 'batas awal'], ['pilu', 'sedih menyayat hati'],
  ['serendipity', 'keberuntungan menemukan hal baik tak sengaja (Inggris)'],
  ['teduh', 'redup dan tenang'], ['gema', 'pantulan bunyi'], ['fajar', 'cahaya pagi sebelum matahari terbit'],
]
function kartuDepan(s) {
  const [depan] = s.deck[s.index]
  return `${head('🃏', 'Flashcard SRS', `Kartu ${s.index + 1} dari ${s.queue.length} antrean sesi ini`)}\n\n` +
    `${bar(s.done, Math.max(1, s.done + s.queue.length))}\n\n*${depan}*\n\n` +
    `_Balik kartu: \`.tool flashcard-srs balik\` · batal: \`.tool flashcard-srs batal\`_`
}

// ---------- dispatcher lokal ----------
const LOCAL_RUNNERS = {
  'cek-ejaan': (t) => cekEjaan(t),
  'nama-tokoh': (t, rng) => namaTokoh(t, rng),
  'cek-kemiripan': (t) => cekKemiripan(t),
  'konsistensi-tokoh': (t) => konsistensiTokoh(t),
  'plot-hole': (t) => plotHole(t),
  'show-dont-tell': (t) => showDontTell(t),
  'cek-pov': (t) => cekPov(t),
  'tata-bahasa': (t) => tataBahasa(t),
  'struktur-kalimat': (t) => strukturKalimat(t),
  'puisi': (t) => puisi(t),
  'pacing-cliffhanger': (t) => pacing(t),
  'suara-tokoh-dialog': (t) => suaraTokoh(t),
  'linimasa-sastra': (t) => linimasa(t),
  'false-friends-phrasal-irregular': (t) => falseFriends(t),
  'bank-kutipan': (t, rng) => bankKutipan(t, rng),
}
const LOCAL_MIN = {
  'cek-ejaan': 5, 'cek-kemiripan': 0, 'konsistensi-tokoh': 50, 'plot-hole': 50,
  'show-dont-tell': 50, 'cek-pov': 50, 'tata-bahasa': 2, 'struktur-kalimat': 5,
  'puisi': 0, 'pacing-cliffhanger': 50, 'suara-tokoh-dialog': 10,
}
export function runLocalTool(slug, input, rng = Math.random) {
  const runner = LOCAL_RUNNERS[slug]
  if (!runner) return null
  const t = String(input || '').trim()
  const min = LOCAL_MIN[slug] ?? 0
  if (t.length < min) return needText(slug, min)
  return runner(t, rng)
}

// ---------- mesin webtools (state sesi per pengirim) ----------
export function createWebTools(deps = {}) {
  const analyzeFn = deps.analyze || analyze
  const search = deps.searchEntries || searchEntries
  const api = deps.api || botApi
  const now = deps.now || Date.now
  const rng = deps.rng || Math.random
  const cefr = new Map()      // key -> {chat,index,skor,at}
  const flash = new Map()     // key -> {deck,queue,done,flipped,at}
  const busy = new Set()
  const TTL = 30 * 60 * 1000
  const keyOf = (m) => phoneOf(m.sender) || String(m.sender || m.chat)
  const fresh = (s) => s && now() - s.at < TTL

  async function handleAi(m, slug, input) {
    const meta = WEB_TOOLS[slug]
    const t = String(input || '').trim()
    if (t.length < (meta.min || 3)) return m.reply(usage(meta.name,
      `.tool ${slug} ${meta.example}`,
      `Minimal ${meta.min || 3} karakter, atau reply teksnya lalu ketik \`.tool ${slug}\`.`))
    if (t.length > 12000) return m.reply(err(meta.name,
      `Teksnya kepanjangan: ${t.length.toLocaleString('id-ID')} karakter. Maksimal 12.000, potong per bagian ya.`))
    const who = keyOf(m)
    if (busy.has(who)) return m.reply(err(meta.name, 'Permintaan AI sebelumnya masih jalan. Tunggu hasilnya dulu ya.'))
    busy.add(who)
    try {
      await m.reply(card(meta.name, '⏳ Lagi diproses AI AKSPEN, tunggu sebentar...', '🤖'))
      const out = await analyzeFn(slug, t)
      return m.reply(`${head('🤖', `${meta.name} AKSPEN`, badge(MODE_BADGE.ai))}\n\n${out}${footer('Hasil AI web AKSPEN, periksa lagi sebelum dipakai')}`)
    } catch (e) {
      console.error(`[rinara] webtool AI ${slug} gagal: code=${e.code || '-'} status=${e.status || '-'}`)
      if (e.code === 'ai_not_configured' || e.code === 'bot_not_configured')
        return m.reply(err(meta.name, 'AI AKSPEN belum dikonfigurasi admin. Coba lagi nanti ya.'))
      if (e.code === 'unauthorized')
        return m.reply(err(meta.name, 'Token bot ditolak server AKSPEN. Admin: cek env AKSPEN_BOT_TOKEN.'))
      if (e.name === 'TimeoutError' || e.name === 'AbortError')
        return m.reply(err(meta.name, 'AI-nya kelamaan menjawab. Coba lagi sebentar ya.'))
      return m.reply(err(meta.name, 'AI-nya gagal jalan. Coba lagi sebentar ya.'))
    } finally { busy.delete(who) }
  }

  function handleCefr(m, input) {
    const key = keyOf(m)
    const t = String(input || '').trim().toLowerCase()
    let s = cefr.get(key)
    if (t === 'batal') { cefr.delete(key); return m.reply(card('Tes Level CEFR', 'Tes dibatalkan. Mulai lagi: `.tool tes-cefr mulai`', '📝')) }
    if (!fresh(s) || t === 'mulai' || t === 'ulang' || !t) {
      s = { chat: m.chat, index: 0, skor: 0, at: now() }
      cefr.set(key, s)
      return m.reply(`${card('Tes Level CEFR', `${CEFR_SOAL.length} soal pilihan ganda, level A1–C1.\nJawab satu-satu pakai \`.tool tes-cefr a\`.`, '📝')}\n\n${soalCefr(s)}`)
    }
    const jawab = /^[a-d]$/.test(t) ? t.charCodeAt(0) - 97 : /^[1-4]$/.test(t) ? Number(t) - 1 : null
    if (jawab === null) return m.reply(err('Tes Level CEFR',
      `Jawab pakai a/b/c/d ya: \`.tool tes-cefr a\`\nSoal ${s.index + 1} belum terjawab.`))
    const benar = jawab === CEFR_SOAL[s.index][3]
    if (benar) s.skor++
    s.index++; s.at = now()
    const umpan = benar ? '✓ Benar!' : `✗ Kurang tepat, jawaban: *${'ABCD'[CEFR_SOAL[s.index - 1][3]]}*.`
    if (s.index >= CEFR_SOAL.length) {
      cefr.delete(key)
      const level = CEFR_LEVEL(s.skor)
      return m.reply(card('Hasil Tes CEFR', [
        umpan, '', row('Skor', `${s.skor} / ${CEFR_SOAL.length}`),
        `   ${bar(s.skor, CEFR_SOAL.length)}`,
        row('Level estimasi', level), '',
        level === 'A1' || level === 'A2' ? 'Fondasi awal. Perbanyak kosakata harian pakai `.tool flashcard-srs mulai`.'
          : level === 'B1' || level === 'B2' ? 'Sudah bisa mandiri. Naikkan lewat bacaan: `.tool kosakata-bacaan-flashcard <teks>`.'
          : 'Mahir! Tantang diri pakai `.tool close-reading-klasik <teks>`.',
        '', '_Estimasi sesi WA, bukan sertifikat CEFR resmi._',
      ].join('\n'), '📝'))
    }
    return m.reply(`${umpan}\n\n${soalCefr(s)}`)
  }

  function handleFlashcard(m, input) {
    const key = keyOf(m)
    const t = String(input || '').trim()
    const low = t.toLowerCase()
    let s = flash.get(key)
    if (!s) s = { deck: DECK_BAWAAN.map(([a, b]) => ({ depan: a, belakang: b, due: 0, interval: 0 })),
      queue: [], done: 0, flipped: false, at: now() }
    flash.set(key, s)
    if (low === 'batal') { s.queue = []; s.flipped = false; return m.reply(card('Flashcard SRS', 'Sesi ulasan diakhiri. Deck tetap tersimpan selama bot nyala.', '🃏')) }
    if (low.startsWith('tambah ')) {
      const parts = t.slice(7).split('|').map(x => x.trim())
      if (parts.length !== 2 || parts.some(p => !p))
        return m.reply(usage('Flashcard SRS', '.tool flashcard-srs tambah kata | arti'))
      s.deck.push({ depan: parts[0], belakang: parts[1], due: 0, interval: 0 })
      return m.reply(ok('Kartu Ditambah', `*${parts[0]}* — ${parts[1]}\nTotal deck: ${s.deck.length} kartu. Ulas: \`.tool flashcard-srs mulai\``))
    }
    if (low === 'daftar') return m.reply(card('Deck Flashcard',
      s.deck.map((k, i) => bullet(`*${k.depan}* — ${k.belakang}${k.due > now() ? ` _(ulas lagi ${new Date(k.due).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' })})_` : ''}`)).join('\n'), '🃏'))
    if (low === 'mulai' || low === 'ulang' || !low || !s.queue.length) {
      const dueIdx = s.deck.map((k, i) => [k, i]).filter(([k]) => k.due <= now()).map(([, i]) => i)
      if (!dueIdx.length) return m.reply(card('Flashcard SRS',
        '✓ Semua kartu sudah diulas, belum ada yang jatuh tempo.\nTambah kartu: `.tool flashcard-srs tambah kata | arti`', '🃏'))
      s.queue = dueIdx.sort(() => rng() - 0.5); s.done = 0; s.flipped = false; s.at = now()
      s.index = s.queue[0]
      return m.reply(kartuDepan({ ...s, deck: s.deck.map(k => [k.depan, k.belakang]) }))
    }
    if (low === 'balik') {
      s.flipped = true
      const k = s.deck[s.queue[0]]
      return m.reply(card('Flashcard SRS', [
        `*${k.depan}*`, '', `▸ ${k.belakang}`, '',
        'Nilai ingatanmu:',
        '`.tool flashcard-srs bisa` · `.tool flashcard-srs ragu` · `.tool flashcard-srs belum`',
      ].join('\n'), '🃏'))
    }
    if (['bisa', 'ragu', 'belum'].includes(low)) {
      if (!s.flipped) return m.reply(err('Flashcard SRS', 'Balik kartunya dulu: `.tool flashcard-srs balik`'))
      const idx = s.queue.shift()
      const k = s.deck[idx]
      if (low === 'belum') { k.interval = 0; k.due = 0; s.queue.push(idx) }
      else if (low === 'ragu') { k.interval = 1; k.due = now() + 86400000 }
      else { k.interval = k.interval >= 3 ? 7 : 3; k.due = now() + k.interval * 86400000 }
      s.done++; s.flipped = false; s.at = now()
      if (!s.queue.length) return m.reply(card('Flashcard SRS', [
        '🎉 Sesi ulasan selesai!', row('Kartu diulas', s.done), row('Total deck', s.deck.length), '',
        'Kartu yang bisa muncul lagi sesuai jadwal SRS (ragu +1 hari, bisa +3/+7 hari).',
        'Tambah kartu: `.tool flashcard-srs tambah kata | arti`',
      ].join('\n'), '🃏'))
      s.index = s.queue[0]
      return m.reply(kartuDepan({ ...s, deck: s.deck.map(x => [x.depan, x.belakang]) }))
    }
    return m.reply(usage('Flashcard SRS & Kosakata', '.tool flashcard-srs mulai',
      'Lainnya: `balik` · `bisa/ragu/belum` · `daftar` · `tambah kata | arti` · `batal`'))
  }

  async function handleRiwayat(m) {
    const phone = phoneOf(m.sender)
    if (!phone) return m.reply(err('Riwayat Analisis',
      'Nomor WA kamu belum terbaca bot (masih ID tersembunyi). Coba chat bot langsung dari nomor kamu ya.'))
    try {
      const data = await api.me(phone)
      return m.reply([
        formatAccount(data, phone), '', formatProgress(data), '',
        card('Riwayat Analisis', [
          'Status & hasil analisis AI/admin lengkapnya ada di web,',
          'karena riwayat per analisis tidak dibuka ke bot.',
          '', `▸ *Riwayat di web*\n   ${AKSPEN_WEB}/tools/riwayat-analisis`,
          '', 'Analisis baru dari WA: `.analisis <teks>` · `.dialog <teks>` · `.narasi <teks>`',
        ].join('\n'), '✍️'),
      ].join('\n'))
    } catch (e) {
      if (e instanceof BotApiError) return m.reply(err('Riwayat Analisis', e.message))
      console.error('[rinara] riwayat-analisis gagal:', e.message)
      return m.reply(err('Riwayat Analisis', 'Ada gangguan menghubungi web AKSPEN. Coba lagi sebentar ya.'))
    }
  }

  // Return true bila slug ditangani di sini (sudah dibalas).
  async function handle(m, slug, input) {
    const meta = WEB_TOOLS[slug]
    if (!meta) return false
    if (meta.mode === 'lokal') { await m.reply(runLocalTool(slug, input, rng)); return true }
    if (meta.mode === 'ai') { await handleAi(m, slug, input); return true }
    if (meta.mode === 'entries') {
      const t = String(input || '').trim()
      if (slug === 'perpustakaan-klasik') { await m.reply(await perpustakaanKlasik(t, search)); return true }
      if (slug === 'kosakata-bacaan-flashcard') { await m.reply(await kosakataBacaan(t, search)); return true }
      if (!t) { await m.reply(usage(meta.name, `.tool ${slug} ${meta.example}`)); return true }
      await m.reply(formatDifferentiatedEntries(slug, t, await search('kosakata', t, 5)))
      return true
    }
    if (slug === 'tes-cefr') { await handleCefr(m, input); return true }
    if (slug === 'flashcard-srs') { await handleFlashcard(m, input); return true }
    if (slug === 'riwayat-analisis') { await handleRiwayat(m); return true }
    return false
  }

  return { handle, _state: { cefr, flash, busy } }
}
export const webTools = createWebTools()

// Konverter & utilitas teks LOKAL Rinara-MD (referensi fitur
// converter/sticker/text PREM18, ditulis ulang bersih).
// Murni Node bawaan (Buffer, crypto, Intl) — tanpa API luar,
// tanpa dependency baru, tanpa eval/Function. Semua fungsi
// melempar Error berpesan ramah kalau input tidak valid;
// plugin yang menerjemahkannya jadi kartu UI.
import { createHash, randomInt, randomUUID } from 'node:crypto'

export const MAX_INPUT = 4000
const need = (text, label = 'teks') => {
  const t = String(text ?? '')
  if (!t.trim()) throw new Error(`${label} kosong`)
  if (t.length > MAX_INPUT) throw new Error(`${label} kepanjangan, maks ${MAX_INPUT} karakter`)
  return t
}

// ---------- encoding ----------
export const base64Encode = (text) => Buffer.from(need(text), 'utf8').toString('base64')
export function base64Decode(text) {
  const t = need(text, 'base64').trim().replace(/\s+/g, '')
    .replace(/-/g, '+').replace(/_/g, '/')
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(t) || t.length % 4 === 1)
    throw new Error('bukan base64 yang valid')
  const buf = Buffer.from(t, 'base64')
  // Round-trip: buang padding lalu bandingkan, biar sampah
  // seperti "!!!!" atau potongan acak tidak lolos diam-diam.
  if (buf.toString('base64').replace(/=+$/, '') !== t.replace(/=+$/, ''))
    throw new Error('bukan base64 yang valid')
  return buf.toString('utf8')
}

export const binaryEncode = (text) => [...Buffer.from(need(text), 'utf8')]
  .map(b => b.toString(2).padStart(8, '0')).join(' ')
export function binaryDecode(text) {
  const t = need(text, 'biner').trim()
  const groups = t.includes(' ') ? t.split(/\s+/) : (t.match(/.{1,8}/g) || [])
  if (!groups.length || groups.some(g => !/^[01]{1,8}$/.test(g)))
    throw new Error('biner hanya boleh berisi 0/1, per byte 8 digit')
  return Buffer.from(groups.map(g => parseInt(g, 2))).toString('utf8')
}

export const hexEncode = (text) => Buffer.from(need(text), 'utf8').toString('hex')
export function hexDecode(text) {
  const t = need(text, 'hex').trim().replace(/^0x/i, '').replace(/[\s:.-]/g, '')
  if (!/^[0-9a-fA-F]+$/.test(t) || t.length % 2)
    throw new Error('hex harus pasangan digit 0-9/a-f')
  return Buffer.from(t, 'hex').toString('utf8')
}

const MORSE = { a:'.-',b:'-...',c:'-.-.',d:'-..',e:'.',f:'..-.',g:'--.',h:'....',i:'..',j:'.---',k:'-.-',l:'.-..',m:'--',n:'-.',o:'---',p:'.--.',q:'--.-',r:'.-.',s:'...',t:'-',u:'..-',v:'...-',w:'.--',x:'-..-',y:'-.--',z:'--..',0:'-----',1:'.----',2:'..---',3:'...--',4:'....-',5:'.....',6:'-....',7:'--...',8:'---..',9:'----.','.':'.-.-.-',',':'--..--','?':'..--..','!':'-.-.--','/':'-..-.','-':'-....-' }
const MORSE_REV = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]))
export const morseEncode = (text) => need(text).toLowerCase().trim().split(/\s+/)
  .map(w => [...w].map(c => MORSE[c] || '').filter(Boolean).join(' ')).join(' / ')
export function morseDecode(text) {
  const t = need(text, 'morse').trim()
  if (!/^[.\-/ ]+$/.test(t)) throw new Error('morse hanya berisi titik, strip, spasi, dan /')
  return t.split('/').map(w => w.trim().split(/\s+/).filter(Boolean)
    .map(c => MORSE_REV[c] ?? '�').join('')).join(' ').trim()
}

export const rot13 = (text) => need(text).replace(/[a-z]/gi,
  c => String.fromCharCode((c <= 'Z' ? 65 : 97) + (c.toLowerCase().charCodeAt(0) - 97 + 13) % 26))
export const urlEncode = (text) => encodeURIComponent(need(text))
export function urlDecode(text) {
  try { return decodeURIComponent(need(text)) }
  catch { throw new Error('persen-encoding URL tidak valid') }
}
export function jsonFormat(text, minify = false) {
  try {
    const v = JSON.parse(need(text, 'JSON'))
    return minify ? JSON.stringify(v) : JSON.stringify(v, null, 2)
  } catch (e) { throw new Error(e.message.startsWith('JSON') ? e.message : 'JSON tidak valid') }
}

// ---------- teks ----------
export function reverseText(text) {
  const t = need(text)
  // Grapheme cluster biar emoji gabungan & aksara tidak pecah.
  if (typeof Intl !== 'undefined' && Intl.Segmenter)
    return [...new Intl.Segmenter('id', { granularity: 'grapheme' }).segment(t)]
      .map(s => s.segment).reverse().join('')
  return [...t].reverse().join('')
}
export const upperText = (text) => need(text).toUpperCase()
export const lowerText = (text) => need(text).toLowerCase()
const SMALL = new Set(['dan','atau','di','ke','dari','yang','untuk','dengan','pada','dalam','atas','bagi','tentang','sebuah','sang','si'])
export function titleCase(text) {
  return need(text).toLowerCase().replace(/\S+/g, (w, off) => {
    const core = w.replace(/^[^a-zà-ÿ0-9]+/i, '')
    if (off > 0 && SMALL.has(core)) return w
    return w.replace(/[a-zà-ÿ]/i, c => c.toUpperCase())
  })
}
export function slugify(text) {
  const s = need(text).normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  if (!s) throw new Error('tidak ada huruf/angka yang bisa dijadikan slug')
  return s
}
export function countText(text) {
  const t = need(text)
  const words = t.trim().split(/\s+/).filter(Boolean)
  const freq = {}
  for (const w of words) {
    const k = w.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, '')
    if (k) freq[k] = (freq[k] || 0) + 1
  }
  return {
    karakter: t.length,
    karakterTanpaSpasi: t.replace(/\s/g, '').length,
    kata: words.length,
    kalimat: (t.match(/[^.!?…]+[.!?…]+/g) || []).length || (t.trim() ? 1 : 0),
    paragraf: t.split(/\n\s*\n/).filter(p => p.trim()).length,
    baris: t.split('\n').length,
    byte: Buffer.byteLength(t, 'utf8'),
    rataRataKata: words.length ? +(words.join('').length / words.length).toFixed(1) : 0,
    berulang: Object.entries(freq).filter(([, n]) => n > 2)
      .sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w, n]) => ({ kata: w, kali: n })),
  }
}

// ---------- kalkulator aman (parser sendiri, tanpa eval) ----------
// Grammar: expr -> term ((+|-) term)* ; term -> factor ((*|/|%) factor)*
// factor -> unary (^ factor)? (kanan-asosiatif) ; unary -> (-|+) unary
// | postfix ; postfix -> primary (%)* ; primary -> angka | konstanta |
// fungsi '(' expr (',' expr)* ')' | '(' expr ')'
// '%' biner = modulo, '%' di ujung = persen (50% = 0.5).
const FUNGSI = {
  sqrt: Math.sqrt, abs: Math.abs, round: Math.round, floor: Math.floor,
  ceil: Math.ceil, sin: Math.sin, cos: Math.cos, tan: Math.tan,
  log: Math.log10, ln: Math.log, exp: Math.exp,
  min: (...a) => Math.min(...a), max: (...a) => Math.max(...a),
}
const KONSTANTA = { pi: Math.PI, e: Math.E, tau: Math.PI * 2 }

function tokenize(src) {
  const tokens = []
  // Tumpukan kurung: 'fn' = kurung fungsi. Di dalamnya koma adalah
  // pemisah argumen (max(1,9)); di luar, koma = desimal Indonesia
  // (1,5). Di dalam fungsi pakai titik desimal: sqrt(2.25).
  const kurung = []
  let i = 0
  while (i < src.length) {
    const c = src[i]
    if (/\s/.test(c)) { i++; continue }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      const desimal = kurung.at(-1) === 'fn' ? '\\.' : '[.,]'
      const m = src.slice(i).match(
        new RegExp(`^(?:\\d+(?:${desimal}\\d+)?|\\.\\d+)(?:[eE][+-]?\\d+)?`))
      if (!m) throw new Error(`angka tidak valid di posisi ${i + 1}`)
      tokens.push({ t: 'num', v: parseFloat(m[0].replace(',', '.')) })
      i += m[0].length; continue
    }
    if (/[a-zA-Z_]/.test(c)) {
      const m = src.slice(i).match(/^[a-zA-Z_][a-zA-Z0-9_]*/)
      tokens.push({ t: 'id', v: m[0].toLowerCase() }); i += m[0].length; continue
    }
    if (c === '(') {
      kurung.push(tokens.at(-1)?.t === 'id' ? 'fn' : 'biasa')
      tokens.push({ t: c }); i++; continue
    }
    if (c === ')') { kurung.pop(); tokens.push({ t: c }); i++; continue }
    if (c === ';') { tokens.push({ t: ',' }); i++; continue }
    if ('+-*/%^,'.includes(c)) { tokens.push({ t: c }); i++; continue }
    throw new Error(`karakter tidak dikenal: "${c}"`)
  }
  return tokens
}

export function calculate(src) {
  const s = need(src, 'ekspresi').trim()
  if (s.length > 500) throw new Error('ekspresi kepanjangan, maks 500 karakter')
  const tokens = tokenize(s)
  let pos = 0
  const peek = () => tokens[pos]
  const eat = (t) => { if (peek()?.t === t) { pos++; return true } return false }
  const expect = (t) => { if (!eat(t)) throw new Error(`diharapkan "${t}"`) }

  function expr() {
    let v = term()
    for (;;) {
      if (eat('+')) v += term()
      else if (eat('-')) v -= term()
      else return v
    }
  }
  function term() {
    let v = factor()
    for (;;) {
      if (eat('*')) v *= factor()
      else if (eat('/')) { const d = factor(); if (d === 0) throw new Error('tidak bisa dibagi nol'); v /= d }
      else if (peek()?.t === '%' && tokens[pos + 1] &&
               ['num', 'id', '('].includes(tokens[pos + 1].t)) {
        pos++; const d = factor(); if (d === 0) throw new Error('tidak bisa modulo nol'); v %= d
      } else return v
    }
  }
  function factor() {
    const base = unary()
    if (eat('^')) return Math.pow(base, factor())
    return base
  }
  function unary() {
    if (eat('-')) return -unary()
    if (eat('+')) return unary()
    let v = primary()
    while (peek()?.t === '%' &&
           !(tokens[pos + 1] && ['num', 'id', '('].includes(tokens[pos + 1].t))) {
      pos++; v /= 100
    }
    return v
  }
  function primary() {
    const tok = tokens[pos++]
    if (!tok) throw new Error('ekspresi belum selesai')
    if (tok.t === 'num') return tok.v
    if (tok.t === '(') { const v = expr(); expect(')'); return v }
    if (tok.t === 'id') {
      if (tok.v in KONSTANTA && peek()?.t !== '(') return KONSTANTA[tok.v]
      const fn = FUNGSI[tok.v]
      if (!fn) throw new Error(`nama tidak dikenal: "${tok.v}"`)
      expect('(')
      const args = [expr()]
      while (eat(',')) args.push(expr())
      expect(')')
      if (!['min', 'max'].includes(tok.v) && args.length !== 1)
        throw new Error(`${tok.v}() butuh tepat 1 argumen`)
      return fn(...args)
    }
    throw new Error(`token tidak terduga: "${tok.t}"`)
  }

  const hasil = expr()
  if (pos < tokens.length) throw new Error('ada sisa ekspresi yang tidak terbaca')
  if (!Number.isFinite(hasil)) throw new Error('hasilnya bukan angka berhingga (tak hingga/NaN)')
  return hasil
}
export const formatAngka = (n) => {
  if (Number.isInteger(n) && Math.abs(n) < 1e15) return String(n)
  return String(parseFloat(n.toPrecision(12)))
}

// ---------- konversi satuan ----------
const SATUAN = {
  panjang: { mm: 0.001, cm: 0.01, m: 1, km: 1000, inci: 0.0254, inch: 0.0254,
    kaki: 0.3048, ft: 0.3048, yard: 0.9144, yd: 0.9144, mil: 1609.344, mi: 1609.344 },
  berat: { mg: 0.000001, g: 0.001, gram: 0.001, kg: 1, ton: 1000,
    ons: 0.1, oz: 0.028349523125, lb: 0.45359237, pon: 0.45359237, kuintal: 100 },
  data: { bit: 1 / 8, b: 1, byte: 1, kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3,
    tb: 1024 ** 4, pb: 1024 ** 5 },
}
export const KATEGORI_SATUAN = ['suhu', ...Object.keys(SATUAN)]
export const daftarSatuan = (kategori) => kategori === 'suhu'
  ? ['c', 'f', 'k', 'r'] : Object.keys(SATUAN[kategori] || {})

const keCelcius = (v, dari) => ({ c: v, f: (v - 32) * 5 / 9, k: v - 273.15, r: (v - 491.67) * 5 / 9 })[dari]
const dariCelcius = (v, ke) => ({ c: v, f: v * 9 / 5 + 32, k: v + 273.15, r: (v + 273.15) * 9 / 5 })[ke]

export function convertUnit(kategori, nilai, dari, ke) {
  const v = Number(nilai)
  if (!Number.isFinite(v)) throw new Error('nilainya harus angka')
  const d = String(dari || '').toLowerCase(), k = String(ke || '').toLowerCase()
  if (kategori === 'suhu') {
    if (!['c', 'f', 'k', 'r'].includes(d) || !['c', 'f', 'k', 'r'].includes(k))
      throw new Error('satuan suhu: c (Celcius), f (Fahrenheit), k (Kelvin), r (Rankine)')
    return dariCelcius(keCelcius(v, d), k)
  }
  const tabel = SATUAN[kategori]
  if (!tabel) throw new Error(`kategori tidak dikenal: ${kategori}`)
  if (!(d in tabel) || !(k in tabel))
    throw new Error(`satuan ${kategori}: ${Object.keys(tabel).join(', ')}`)
  return v * tabel[d] / tabel[k]
}

// Parse "100 cm ke m" / "100cm m" / "32 f c". kategoriHint membatasi
// pencarian; tanpa hint kategori dicari dari satuan asal+tujuan.
export function parseUnitConversion(text, kategoriHint = '') {
  const t = need(text, 'konversi').trim().toLowerCase()
    .replace(/(-?\d+(?:[.,]\d+)?)\s*°?\s*([a-z]+)/, '$1 $2')
  const m = t.match(/^(-?\d+(?:[.,]\d+)?)\s+([a-z]+)(?:\s+(?:ke|to|jadi|->|=))?\s+([a-z]+)$/)
  if (!m) throw new Error('format: <nilai> <satuan asal> <satuan tujuan>, mis. 100 cm m')
  const nilai = parseFloat(m[1].replace(',', '.'))
  const kategori = kategoriHint || KATEGORI_SATUAN.find(k =>
    daftarSatuan(k).includes(m[2]) && daftarSatuan(k).includes(m[3]))
  if (!kategori) throw new Error(`satuan "${m[2]}" ke "${m[3]}" tidak dikenal / beda kategori`)
  return { kategori, nilai, dari: m[2], ke: m[3],
    hasil: convertUnit(kategori, nilai, m[2], m[3]) }
}

// ---------- romawi & terbilang ----------
const ROMAWI = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],
  [50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']]
export function toRoman(n) {
  const v = Number(n)
  if (!Number.isInteger(v) || v < 1 || v > 3999)
    throw new Error('romawi hanya untuk bilangan bulat 1–3999')
  let sisa = v, out = ''
  for (const [nilai, lambang] of ROMAWI)
    while (sisa >= nilai) { out += lambang; sisa -= nilai }
  return out
}
export function fromRoman(text) {
  const t = need(text, 'romawi').trim().toUpperCase()
  if (!/^[MDCLXVI]+$/.test(t)) throw new Error('hanya huruf M D C L X V I')
  let total = 0, i = 0
  for (const [nilai, lambang] of ROMAWI)
    while (t.startsWith(lambang, i)) { total += nilai; i += lambang.length }
  // Kanonis: hasil harus persis ejaan baku, tolak IIII/VV/IC dsb.
  if (i !== t.length || total < 1 || total > 3999 || toRoman(total) !== t)
    throw new Error(`"${t}" bukan penulisan romawi yang baku`)
  return total
}

const SATUAN_KATA = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan']
function tigaDigit(n) {
  const parts = []
  const ratus = Math.floor(n / 100), sisa = n % 100
  if (ratus === 1) parts.push('seratus')
  else if (ratus) parts.push(`${SATUAN_KATA[ratus]} ratus`)
  if (sisa >= 20) {
    parts.push(`${SATUAN_KATA[Math.floor(sisa / 10)]} puluh`)
    if (sisa % 10) parts.push(SATUAN_KATA[sisa % 10])
  } else if (sisa === 10) parts.push('sepuluh')
  else if (sisa === 11) parts.push('sebelas')
  else if (sisa > 11) parts.push(`${SATUAN_KATA[sisa - 10]} belas`)
  else if (sisa) parts.push(SATUAN_KATA[sisa])
  return parts.join(' ')
}
const SKALA = ['', 'ribu', 'juta', 'miliar', 'triliun', 'kuadriliun']
export function terbilang(input) {
  const raw = String(input ?? '').trim().replace(/\s/g, '')
  const m = raw.match(/^(-?)(\d+)(?:[.,](\d+))?$/)
  if (!m) throw new Error('terbilang butuh angka, mis. 1500000 atau 3,14')
  const bulat = m[2].replace(/^0+(?=\d)/, '')
  if (bulat.length > 18) throw new Error('maksimal sampai kuadriliun (18 digit)')
  let kata
  if (bulat === '0') kata = 'nol'
  else {
    const grup = []
    for (let i = bulat.length; i > 0; i -= 3)
      grup.unshift(parseInt(bulat.slice(Math.max(0, i - 3), i), 10))
    kata = grup.map((g, idx) => {
      if (!g) return ''
      const skala = SKALA[grup.length - 1 - idx]
      if (g === 1 && skala === 'ribu') return 'seribu'
      return `${tigaDigit(g)}${skala ? ' ' + skala : ''}`
    }).filter(Boolean).join(' ')
  }
  if (m[3]) kata += ' koma ' + [...m[3]].map(d => d === '0' ? 'nol' : SATUAN_KATA[+d]).join(' ')
  return (m[1] ? 'minus ' : '') + kata
}

// ---------- acak & hash (crypto bawaan) ----------
export function generatePassword(panjang = 16, { simbol = true, angka = true, hurufBesar = true } = {}) {
  const len = Math.floor(Number(panjang))
  if (!Number.isFinite(len) || len < 4 || len > 128)
    throw new Error('panjang password 4–128')
  const kelas = ['abcdefghjkmnpqrstuvwxyz'] // tanpa i/l/o biar tidak tertukar
  if (hurufBesar) kelas.push('ABCDEFGHJKMNPQRSTUVWXYZ')
  if (angka) kelas.push('23456789')
  if (simbol) kelas.push('!@#$%^&*()-_=+[]{}<>?')
  const semua = kelas.join('')
  // Jamin tiap kelas muncul minimal sekali, sisanya acak,
  // lalu kocok Fisher-Yates pakai randomInt (bukan Math.random).
  const chars = kelas.map(k => k[randomInt(k.length)])
  while (chars.length < len) chars.push(semua[randomInt(semua.length)])
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.slice(0, len).join('')
}
export function generateUuid(jumlah = 1) {
  const n = Math.floor(Number(jumlah))
  if (!Number.isFinite(n) || n < 1 || n > 10) throw new Error('jumlah UUID 1–10')
  return Array.from({ length: n }, () => randomUUID())
}
export const ALGO_HASH = ['sha256', 'sha512', 'sha1', 'md5']
export function hashText(algo, text) {
  const a = String(algo || '').toLowerCase().replace('-', '')
  if (!ALGO_HASH.includes(a)) throw new Error(`algoritma hash: ${ALGO_HASH.join(', ')}`)
  return createHash(a).update(need(text), 'utf8').digest('hex')
}

// ---------- sertifikat & quote (teks) ----------
const wrap = (text, width) => {
  const lines = []
  for (const para of String(text).split('\n')) {
    let line = ''
    for (const w of para.split(/\s+/).filter(Boolean)) {
      if (line && (line + ' ' + w).length > width) { lines.push(line); line = w }
      else line = line ? line + ' ' + w : w
    }
    lines.push(line)
  }
  return lines
}
const tengah = (text, width) => {
  const t = String(text)
  if (t.length >= width) return t
  const kiri = Math.floor((width - t.length) / 2)
  return ' '.repeat(kiri) + t + ' '.repeat(width - t.length - kiri)
}
export function certificateText({ nama, judul = 'Sertifikat Penghargaan',
  deskripsi = '', tanggal = '' } = {}) {
  const name = need(nama, 'nama penerima').trim().slice(0, 60)
  const W = 42
  const isi = [
    tengah('🏆', W), tengah(String(judul).toUpperCase().slice(0, W), W),
    tengah('─'.repeat(24), W), tengah('Diberikan kepada:', W), '',
    tengah(name, W), tengah('─'.repeat(Math.min(name.length + 4, W)), W),
  ]
  if (deskripsi) isi.push('', ...wrap(String(deskripsi).slice(0, 300), W - 4)
    .map(l => tengah(l, W)))
  isi.push('', tengah(tanggal || new Date().toLocaleDateString('id-ID',
    { day: 'numeric', month: 'long', year: 'numeric' }), W))
  const garis = '═'.repeat(W + 2)
  return ['╔' + garis + '╗',
    ...isi.map(l => `║ ${l.padEnd(W)} ║`),
    '╚' + garis + '╝'].join('\n')
}
export function quoteText(text, penulis = '') {
  const t = need(text, 'kutipan').trim().slice(0, 500)
  const lines = wrap(t, 36)
  const out = ['❝', ...lines.map(l => `   ${l}`), '❞']
  if (String(penulis).trim()) out.push(`      — ${String(penulis).trim().slice(0, 60)}`)
  return out.join('\n')
}

// ---------- media quoted (sticker/toimg) ----------
// m.quoted.raw dari handler = quotedMessage (objek message Baileys).
// Bungkus ephemeral/viewOnce dibuka; kembalikan jenis + mimetype.
export function quotedMediaInfo(raw) {
  let msg = raw?.message || raw || {}
  for (let i = 0; i < 3; i++) {
    const inner = msg.ephemeralMessage?.message || msg.viewOnceMessage?.message ||
      msg.viewOnceMessageV2?.message || msg.documentWithCaptionMessage?.message
    if (!inner) break
    msg = inner
  }
  const kinds = [['imageMessage', 'image'], ['stickerMessage', 'sticker'],
    ['videoMessage', 'video'], ['audioMessage', 'audio'], ['documentMessage', 'document']]
  for (const [key, kind] of kinds)
    if (msg[key]) return { kind, mimetype: msg[key].mimetype || '', message: msg }
  return { kind: '', mimetype: '', message: msg }
}
export const isWebp = (buf) => Buffer.isBuffer(buf) && buf.length >= 12 &&
  buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP'
export const mediaMagic = (buf) => {
  if (!Buffer.isBuffer(buf) || buf.length < 4) return ''
  if (isWebp(buf)) return 'webp'
  if (buf[0] === 0x89 && buf[1] === 0x50) return 'png'
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'jpeg'
  if (buf.toString('ascii', 0, 3) === 'GIF') return 'gif'
  return ''
}

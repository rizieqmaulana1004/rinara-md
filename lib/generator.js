// Generator AI premium Rinara-MD (khusus premium, owner lolos):
// teks lewat POST /api/v1/bot/analyze kind gen-* (AI web AKSPEN
// yang sama, bot tidak pegang key provider), cover lewat
// POST /api/v1/bot/cover. Token bersama env AKSPEN_BOT_TOKEN,
// sama kayak lib/analisis.js.
//
// Kontrak cover server: {text,prompt} -> gambar sebagai URL
// ({url}/{image_url}/...) ATAU base64 ({b64}/{base64}/
// {image_base64}/data URI), caption opsional {caption}/{reply}.
// Bot menerima dua-duanya supaya perubahan bentuk respons server
// tidak mematahkan pengiriman gambar di WA.
import { botConfig } from './analisis.js'

// Satu sumber kebenaran command generator: plugin, panel menu,
// dan exempt limit semua membaca tabel ini, tidak ada daftar
// command yang ditulis ulang di tempat lain.
export const GENERATORS = {
  genjudul: { kind: 'gen-judul', label: 'Generator Judul',
    desc: 'Ide judul + tagline dari tema/premis',
    example: '.genjudul fantasi, sekolah sihir, tokoh utama pemalu', min: 3 },
  gencover: { cover: true, label: 'Generator Cover',
    desc: 'Cover novel dari judul & tema',
    example: '.gencover Senja di Ujung Kota | romance, kota hujan, nuansa hangat', min: 3 },
  genbab: { kind: 'gen-bab', label: 'Generator Bab',
    desc: 'Draf bab dari outline/premis',
    example: '.genbab Bab 1: Rina pindah ke kota baru lalu menemukan surat misterius', min: 10 },
  genlanjut: { kind: 'gen-lanjut', label: 'Generator Lanjutan',
    desc: 'Lanjutkan teks/bab (bisa reply teksnya)',
    example: '.genlanjut <teks terakhir babmu>', min: 50 },
  gentokoh: { kind: 'gen-tokoh', label: 'Generator Tokoh',
    desc: 'Profil tokoh lengkap dari konsep singkat',
    example: '.gentokoh detektif muda yang takut gelap', min: 3 },
  genhook: { kind: 'gen-hook', label: 'Generator Hook',
    desc: 'Hook pembuka bab yang bikin penasaran',
    example: '.genhook premis: gadis menemukan pintu ke masa lalu', min: 10 },
  genending: { kind: 'gen-ending', label: 'Generator Ending',
    desc: 'Ide & draf penutup cerita',
    example: '.genending romance, dua sahabat berpisah 10 tahun', min: 10 },
  genworld: { kind: 'gen-world', label: 'Generator Worldbuilding',
    desc: 'Dunia, aturan, tempat & konflik latar',
    example: '.genworld kerajaan terapung di atas awan', min: 3 },
}
export const GENERATOR_COMMANDS = ['generator', ...Object.keys(GENERATORS)]
// Premium: batas bahan sama kayak analisis premium (24.000).
export const GENERATOR_MAX_CHARS = 24000
const MAX_COVER_BYTES = 16 * 1024 * 1024

const str = v => (typeof v === 'string' && v.trim() ? v.trim() : '')

// Mimetype dari magic bytes bila server tidak menyebutkannya.
function sniffMime(buf) {
  if (buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50 &&
      buf[2] === 0x4e && buf[3] === 0x47) return 'image/png'
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8) return 'image/jpeg'
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' &&
      buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp'
  if (buf.length > 6 && buf.toString('ascii', 0, 3) === 'GIF') return 'image/gif'
  return undefined
}

// Respons /bot/cover -> {url, caption} atau {buffer, mimetype,
// caption}. Bentuk tak dikenal/kosong: throw code cover_invalid
// biar plugin menampilkan pesan ramah, bukan gambar rusak.
export function parseCoverResponse(data, web = '') {
  const caption = str(data?.caption) || str(data?.reply)
  const nested = (data?.image && typeof data.image === 'object') ? data.image
    : (data?.data && typeof data.data === 'object') ? data.data : {}
  let url = str(data?.url) || str(data?.image_url) || str(data?.imageUrl) ||
    str(data?.cover_url) || str(data?.coverUrl) || str(nested.url) ||
    (str(data?.image).startsWith('http') ? str(data.image) : '')
  if (url.startsWith('/') && web) url = web.replace(/\/$/, '') + url
  if (/^https?:\/\//.test(url)) return { url, caption }

  let b64 = str(data?.b64_json) || str(data?.b64) || str(data?.base64) ||
    str(data?.image_base64) ||
    str(data?.imageBase64) || str(data?.cover_base64) || str(nested.b64_json) ||
    str(nested.b64) ||
    str(nested.base64) ||
    (typeof data?.image === 'string' ? str(data.image) : '') ||
    (typeof data?.data === 'string' ? str(data.data) : '')
  let mimetype = str(data?.mimetype) || str(data?.mime_type) ||
    str(data?.content_type) || str(nested.mimetype) || undefined
  const dataUri = b64.match(/^data:([^;,]+);base64,(.*)$/s)
  if (dataUri) { mimetype = mimetype || dataUri[1]; b64 = dataUri[2] }
  b64 = b64.replace(/\s+/g, '')
  if (!b64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) {
    const e = new Error('cover_invalid'); e.code = 'cover_invalid'; throw e
  }
  const buffer = Buffer.from(b64, 'base64')
  if (!buffer.length || buffer.length > MAX_COVER_BYTES) {
    const e = new Error('cover_invalid'); e.code = 'cover_invalid'; throw e
  }
  return { buffer, mimetype: mimetype || sniffMime(buffer), caption }
}

export async function generateCover(text, { env = process.env, fetchFn = fetch } = {}) {
  const { web, token } = botConfig(env)
  if (!token) {
    const e = new Error('ai_not_configured'); e.code = 'ai_not_configured'; throw e
  }
  const res = await fetchFn(`${web}/api/v1/bot/cover`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Bot-Token': token },
    // text + prompt dua-duanya: server boleh membaca salah satu.
    body: JSON.stringify({ text, prompt: text }),
    // Generate gambar server bisa 30-200 detik (muse2api
    // async), jangan dipotong di tengah.
    signal: AbortSignal.timeout(300000),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const code = (typeof data?.error === 'string' ? data.error : data?.error?.code) ||
      data?.code || (res.status === 429 ? 'rate_limited' : `http_${res.status}`)
    const e = new Error(code); e.code = code; e.status = res.status
    // Server menyertakan prompt cover final saat provider
    // gambar gagal (502 ai_image_unavailable): teruskan ke
    // plugin supaya member dapat prompt siap pakai, bukan
    // pesan gagal generik.
    if (typeof data?.prompt === 'string' && data.prompt.trim()) e.prompt = data.prompt.trim()
    throw e
  }
  return parseCoverResponse(data, web)
}

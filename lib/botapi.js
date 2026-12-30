// Klien API bot AKSPEN (endpoint /api/v1/bot/* di server web AKSPEN):
// tautkan nomor WA <-> akun web, profil/progres, Tes Pemahaman.
// Semua request pakai header X-Bot-Token (env AKSPEN_BOT_TOKEN, token
// yang sama dengan env server AKSPEN) dan base env AKSPEN_API_URL
// (default https://akspenrusa.my.id). Password member hanya diteruskan
// sekali lewat HTTPS, tidak disimpan/dilog bot.
//
// Kontrak server:
//   POST   /api/v1/bot/link              {phone,email,password}
//   DELETE /api/v1/bot/link              {phone}
//   GET    /api/v1/bot/me?phone=
//   GET    /api/v1/bot/quiz/{slug}?phone=   -> {quiz,session_id,my}
//   POST   /api/v1/bot/quiz/{slug}/submit   {phone,answers,session_id}
// answers = posisi pilihan (0-based) sesuai urutan opsi yang dikirim
// server, sama seperti submit quiz web. Hasil submit mengikuti web:
// {score_percent,total,passed,pass_score,new_badges}.
import { botConfig } from './analisis.js'

export { botConfig }

// Nomor WA pengirim -> format phone API (62...). null bila pengirim
// masih LID (nomor asli belum terbaca): menautkan LID sebagai "nomor"
// akan mengunci akun ke identitas yang salah, jadi ditolak di bot.
export function phoneOf(sender) {
  const jid = String(sender || '')
  if (jid.endsWith('@lid')) return null
  let n = jid.split('@')[0].split(':')[0].replace(/\D/g, '')
  if (n.startsWith('0')) n = '62' + n.slice(1)
  return n.length >= 10 ? n : null
}

export function parseTautkan(text) {
  const parts = String(text || '').split('|').map(s => s.trim())
  if (parts.length !== 2 || parts.some(p => !p)) return null
  const [email, password] = parts
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  return { email: email.toLowerCase(), password }
}

// Pesan ramah per kode error server ({error:"code",message}).
// Kode tak dikenal: pakai message server bila ada, selain itu generik.
// Password tidak pernah ikut di pesan/log.
const ERRORS = {
  bot_not_configured: 'Fitur akun belum dikonfigurasi admin. Coba lagi nanti ya.',
  unauthorized: 'Token bot ditolak server AKSPEN. Admin: cek env AKSPEN_BOT_TOKEN di bot, samakan dengan server, restart bot.',
  invalid_credentials: 'Email atau password salah. Cek lagi, atau login dulu di web AKSPEN buat memastikan.',
  invalid_email: 'Format email tidak valid.',
  email_not_verified: 'Email akunmu belum terverifikasi. Klik link verifikasi di email dulu ya.',
  account_suspended: 'Akun AKSPEN kamu lagi ditangguhkan. Hubungi admin AKSPEN ya.',
  user_not_found: 'Akun dengan email itu tidak ditemukan. Daftar dulu pakai `.daftar` atau di web.',
  not_linked: 'Nomor WA ini belum tertaut ke akun AKSPEN.\nTautkan dulu di chat pribadi: `.tautkan email | password`',
  already_linked: 'Nomor WA ini sudah tertaut ke akun lain. Putuskan dulu pakai `.putuskan`, baru tautkan lagi.',
  phone_taken: 'Nomor WA ini sudah tertaut ke akun lain. Putuskan dulu pakai `.putuskan`.',
  material_not_found: 'Materinya tidak ditemukan. Cek daftar pakai `.materi`.',
  quiz_not_found: 'Materi ini belum punya Tes Pemahaman.',
  invalid_answers: 'Jawaban tidak valid. Mulai lagi pakai `.tes`.',
  invalid_session: 'Sesi tes kedaluwarsa. Mulai lagi pakai `.tes`.',
  quiz_attempt_limit: 'Batas percobaan tes hari ini habis. Coba lagi besok ya.',
  rate_limited: 'Terlalu sering mencoba, tunggu sebentar lalu coba lagi.',
}

export class BotApiError extends Error {
  constructor(code, status, message) {
    super(message || ERRORS[code] || 'Server AKSPEN lagi bermasalah. Coba lagi sebentar ya.')
    this.code = code
    this.status = status
  }
}

export function createBotApi({ env = process.env, fetchFn = fetch } = {}) {
  async function call(method, path, body) {
    const { web, token } = botConfig(env)
    if (!token) throw new BotApiError('bot_not_configured', 503)
    let res
    try {
      res = await fetchFn(`${web}/api/v1${path}`, {
        method,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'Rinara-MD/2.0',
          'X-Bot-Token': token,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(20000),
      })
    } catch (e) {
      if (e.name === 'TimeoutError' || e.name === 'AbortError') {
        throw new BotApiError('timeout', 0, 'Server AKSPEN tidak menjawab. Coba lagi sebentar ya.')
      }
      throw new BotApiError('network', 0, 'Bot gagal menghubungi server AKSPEN. Coba lagi sebentar ya.')
    }
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      const code = (typeof data?.error === 'string' ? data.error : data?.error?.code) ||
        data?.code || (res.status === 429 ? 'rate_limited' : `http_${res.status}`)
      // message server dipakai hanya bila kode tidak dikenal bot,
      // supaya copy bot tetap konsisten.
      throw new BotApiError(code, res.status, ERRORS[code] ? undefined : data?.message)
    }
    return data
  }

  return {
    link: (phone, email, password) => call('POST', '/bot/link', { phone, email, password }),
    unlink: (phone) => call('DELETE', '/bot/link', { phone }),
    me: (phone) => call('GET', `/bot/me?phone=${encodeURIComponent(phone)}`),
    quiz: (slug, phone) =>
      call('GET', `/bot/quiz/${encodeURIComponent(slug)}?phone=${encodeURIComponent(phone)}`),
    submitQuiz: (slug, phone, answers, sessionId) =>
      call('POST', `/bot/quiz/${encodeURIComponent(slug)}/submit`,
        { phone, answers, session_id: sessionId }),
  }
}

export const botApi = createBotApi()

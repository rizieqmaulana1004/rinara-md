// Daftar akun AKSPEN lewat bot = akun web yang sama.
// POST /api/v1/auth/register (rate limit IP+email di server, verifikasi
// email dikirim server). Password hanya diteruskan sekali lewat HTTPS,
// tidak disimpan/dilog bot.
import { config } from '../config.js'

export function parseDaftar(text) {
  const parts = String(text || '').split('|').map(s => s.trim())
  if (parts.length !== 4 || parts.some(p => !p)) return null
  const [full_name, username, email, password] = parts
  return { full_name, username: username.toLowerCase(), email: email.toLowerCase(), password }
}

const ERRORS = {
  invalid_full_name: 'Nama lengkap tidak valid.',
  invalid_username: 'Username tidak valid (huruf kecil, angka, titik/garis bawah).',
  invalid_email: 'Format email tidak valid.',
  password_too_short: 'Password minimal 8 karakter.',
  password_too_long: 'Password maksimal 72 karakter.',
  password_too_weak: 'Password terlalu gampang ditebak, ganti yang lebih kuat.',
  email_taken: 'Email sudah terdaftar. Login aja di web.',
  username_taken: 'Username sudah dipakai, coba yang lain.',
  rate_limited: 'Terlalu sering mencoba, tunggu sebentar lalu coba lagi.',
}

export async function registerAkspen(data, fetchFn = fetch) {
  const res = await fetchFn(`${config.web}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'Rinara-MD/2.0' },
    body: JSON.stringify({ ...data, password_confirmation: data.password, preferred_language: 'id' }),
    signal: AbortSignal.timeout(20000),
  })
  const body = await res.json().catch(() => ({}))
  if (res.ok) return { ok: true, username: body.user?.username || data.username }
  const code = body.error?.code || body.code || (res.status === 429 ? 'rate_limited' : '')
  return { ok: false, message: ERRORS[code] || 'Pendaftaran gagal, cek lagi data kamu atau daftar di web.' }
}

// Rate limit bot per nomor: maks 3 percobaan/jam.
const attempts = new Map()
export function daftarAllowed(sender, now = Date.now()) {
  const key = String(sender || '').split('@')[0]
  const list = (attempts.get(key) || []).filter(t => now - t < 3600_000)
  if (list.length >= 3) { attempts.set(key, list); return false }
  list.push(now); attempts.set(key, list); return true
}

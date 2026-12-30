// Tools AKSPEN RUSA buat Rinara-MD.
// Jalur utama: endpoint publik web AKSPEN (proxy backend ke panel dataset),
// jadi token panel tidak perlu ada di bot. Bila mau langsung ke panel,
// isi env AKSPEN_PANEL_URL + AKSPEN_PANEL_TOKEN di panel hosting bot,
// jangan hardcode/commit token.
const WEB = (process.env.AKSPEN_API_URL || 'https://akspenrusa.my.id').replace(/\/$/, '')
const PANEL = (process.env.AKSPEN_PANEL_URL || '').replace(/\/$/, '')
const TOKEN = process.env.AKSPEN_PANEL_TOKEN || ''

export const AKSPEN_WEB = WEB
export const TYPES = {
  kamus: 'kosakata', kosakata: 'kosakata', idiom: 'idiom', peribahasa: 'idiom',
  istilah: 'istilah', kolokasi: 'kolokasi', aksara: 'aksara',
  daerah: 'bahasa-daerah', ipa: 'ipa', fonetik: 'ipa', konjugasi: 'konjugasi'
}

export async function searchEntries(type, q, limit = 5) {
  const params = new URLSearchParams({ q, type, limit: String(limit) })
  const headers = { Accept: 'application/json', 'User-Agent': 'Rinara-MD/1.0' }
  let url
  if (PANEL && TOKEN) {
    url = `${PANEL}/v1/tools/entries?${params}`
    headers.Authorization = `Bearer ${TOKEN}`
  } else {
    url = `${WEB}/api/v1/tools/entries?${params}`
  }
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`AKSPEN API HTTP ${res.status}`)
  const data = await res.json()
  return Array.isArray(data.results) ? data.results : []
}

export function formatEntries(title, q, results) {
  if (!results.length) return `*${title} AKSPEN*\n\n"${q}" tidak ditemukan. Coba kata lain, atau buka ${WEB}/tools`
  const body = results.map((r, i) => {
    let s = `${i + 1}. *${r.term}*`
    if (r.meaning) s += `\n${r.meaning}`
    if (r.example) s += `\n_Contoh: ${r.example}_`
    if (r.detail) s += `\n${r.detail}`
    return s
  }).join('\n\n')
  return `*${title} AKSPEN* — ${q}\n\n${body}\n\n${WEB}/tools`
}

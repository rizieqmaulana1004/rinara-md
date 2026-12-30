// Klien API web AKSPEN RUSA buat Rinara-MD: semua fitur bot
// lewat API/AI web yang sama, bukan provider/config terpisah.
import { config } from '../config.js'
import { card, head, item, link, footer } from './ui.js'

const WEB = config.web
export const AKSPEN_WEB = WEB

// ---- Tools bahasa/kepenulisan ----
export const TOOL_TYPES = {
  kamus: 'kosakata', kosakata: 'kosakata', idiom: 'idiom', peribahasa: 'idiom',
  istilah: 'istilah', kolokasi: 'kolokasi', aksara: 'aksara',
  daerah: 'bahasa-daerah', ipa: 'ipa', fonetik: 'ipa', konjugasi: 'konjugasi',
}

export const TYPES = TOOL_TYPES // alias kompatibilitas plugin lama
export async function searchEntries(type, q, limit = 5, fetchFn = fetch) {
  const params = new URLSearchParams({ q, type, limit: String(limit) })
  const headers = { Accept: 'application/json', 'User-Agent': 'Rinara-MD/2.0' }
  const url = `${WEB}/api/v1/tools/entries?${params}`
  const res = await fetchFn(url, { headers, signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`AKSPEN API HTTP ${res.status}`)
  const data = await res.json()
  return Array.isArray(data.results) ? data.results : []
}

export function formatEntries(title, q, results) {
  if (!results.length) return card(`${title} AKSPEN`, `“${q}” belum ditemukan.
Coba ejaan lain, atau jelajahi tools di web AKSPEN.`)
  const body = results.map((r,i)=>item(i+1,r.term,'',[
    r.meaning,
    r.example && `_Contoh: ${String(r.example).slice(0,220)}_`,
    r.detail && String(r.detail).slice(0,220)].filter(Boolean).join('\n'))).join('\n\n')
  return `${head('🔎',`${title} AKSPEN`,`Hasil untuk “${q}”`)}

${body}${footer('Sumber: Tools AKSPEN RUSA')}`
}

// ---- Info komunitas ----
export function formatInfo() {
  return card('AKSPEN RUSA', [
    '_Komunitas Aksara Pena Seluruh Indonesia_',
    'Tools bahasa & kepenulisan/sastra dari WhatsApp.',
    'Baca materi & novel hanya di web AKSPEN.',
    '',
    link('Web', WEB),
    link('Materi', `${WEB}/materi`),
    link('Tools', `${WEB}/tools`),
    link('Novel', `${WEB}/novel`),
    link('Aplikasi', `${WEB}/unduh`),
    '',
    'Ketik `.menu` buat daftar command.',
  ].join('\n'))
}

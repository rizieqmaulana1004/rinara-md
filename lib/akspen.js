// Klien API web AKSPEN RUSA buat Rinara-MD: semua fitur bot
// lewat API/AI web yang sama, bukan provider/config terpisah.
import { config } from '../config.js'
import { card, head, item, link, footer } from './ui.js'

const WEB = config.web
export const AKSPEN_WEB = WEB

async function getJson(url, headers = {}) {
  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'Rinara-MD/2.0', ...headers },
    signal: AbortSignal.timeout(20000),
  })
  if (!res.ok) throw new Error(`AKSPEN API HTTP ${res.status}`)
  return res.json()
}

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

// ---- Materi ----
// API publik existing: GET /api/v1/akspen-materials (list, body kosong)
// dan GET /api/v1/akspen-materials/{slug} -> {material:{...,body}}.
export async function listMaterials(fetchFn = fetch) {
  const res = await fetchFn(`${WEB}/api/v1/akspen-materials`, {
    headers: { Accept: 'application/json', 'User-Agent': 'Rinara-MD/2.0' },
    signal: AbortSignal.timeout(20000),
  })
  if (!res.ok) throw new Error(`AKSPEN API HTTP ${res.status}`)
  const data = await res.json()
  return Array.isArray(data.materials) ? data.materials : []
}

export async function getMaterial(slug, fetchFn = fetch) {
  const res = await fetchFn(`${WEB}/api/v1/akspen-materials/${encodeURIComponent(slug)}`, {
    headers: { Accept: 'application/json', 'User-Agent': 'Rinara-MD/2.0' },
    signal: AbortSignal.timeout(20000),
  })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`AKSPEN API HTTP ${res.status}`)
  const data = await res.json()
  return data.material || null
}

export function filterMaterials(materials, q = '') {
  const needle = q.trim().toLowerCase()
  if (!needle) return materials
  return materials.filter(m =>
    [m.title, m.theme, m.type_name, m.summary, ...(m.keywords || [])]
      .join(' ').toLowerCase().includes(needle))
}

// ---- Novel member ----
export async function listNovels(limit = 10) {
  const data = await getJson(`${WEB}/api/v1/akspen-novels?limit=${limit}`)
  return Array.isArray(data.novels) ? data.novels : []
}

export function formatNovels(novels, q = '') {
  const needle = q.trim().toLowerCase()
  const rows = (needle ? novels.filter(n=>[n.title,n.genre,n.author?.display_name,n.synopsis].join(' ').toLowerCase().includes(needle)) : novels).slice(0,10)
  if (!rows.length) return card('Novel Member', `Belum ada novel cocok “${q}”.
Coba judul atau penulis lain.`)
  const body = rows.map((n,i)=>{const meta=[n.author?.display_name&&`oleh ${n.author.display_name}`,n.genre,n.status==='ongoing'?'Berlanjut':n.status].filter(Boolean).join(' · ');return item(i+1,n.title,meta,`${WEB}/novel/${n.slug}`)}).join('\n\n')
  return `${head('📖','Novel Member AKSPEN',needle?`Hasil untuk “${q}”`:'Karya terbaru member')}

${body}${footer('Baca gratis sesama member di web AKSPEN')}`
}

// ---- Info komunitas ----
export function formatInfo() {
  return card('AKSPEN RUSA', [
    '_Komunitas Aksara Pena Seluruh Indonesia_',
    'Belajar bahasa & kepenulisan/sastra,',
    'baca dan terbitkan novel member gratis.',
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

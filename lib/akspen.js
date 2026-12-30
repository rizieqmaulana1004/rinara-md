// Klien API publik AKSPEN RUSA buat Rinara-MD.
// Satu-satunya API luar selain provider AI: web AKSPEN sendiri.
// Endpoint publik, tanpa token di bot. Opsional AKSPEN_PANEL_URL +
// AKSPEN_PANEL_TOKEN (env saja) buat tools langsung ke panel dataset.
import { config } from '../config.js'
import { card, head, item, note, footer } from './ui.js'

const WEB = config.web
const PANEL = (process.env.AKSPEN_PANEL_URL || '').replace(/\/$/, '')
const PANEL_TOKEN = process.env.AKSPEN_PANEL_TOKEN || ''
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
  let url
  if (PANEL && PANEL_TOKEN) {
    url = `${PANEL}/v1/tools/entries?${params}`
    headers.Authorization = `Bearer ${PANEL_TOKEN}`
  } else {
    url = `${WEB}/api/v1/tools/entries?${params}`
  }
  const res = await fetchFn(url, { headers, signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`AKSPEN API HTTP ${res.status}`)
  const data = await res.json()
  return Array.isArray(data.results) ? data.results : []
}

export function formatEntries(title, q, results) {
  if (!results.length) return card(`${title} AKSPEN`, `“${q}” belum ditemukan.
Coba ejaan lain, atau jelajahi tools di web AKSPEN.`)
  const body = results.map((r,i)=>item(i+1,r.term,r.meaning||'',[
    r.example && `_Contoh: ${String(r.example).slice(0,220)}_`,
    r.detail && String(r.detail).slice(0,220)].filter(Boolean).join('\n   '))).join('\n\n')
  return `${head('🔎',`${title} AKSPEN`,`Hasil untuk “${q}”`)}

${body}${footer('Sumber: Tools AKSPEN RUSA')}`
}

// ---- Materi ----
export async function listMaterials() {
  const data = await getJson(`${WEB}/api/v1/akspen-materials`)
  return Array.isArray(data.materials) ? data.materials : []
}

export function formatMaterials(materials, q = '') {
  const needle = q.trim().toLowerCase()
  const rows = (needle ? materials.filter(m=>[m.title,m.theme,m.type_name,m.summary,...(m.keywords||[])].join(' ').toLowerCase().includes(needle)) : materials).slice(0,10)
  if (!rows.length) return card('Materi AKSPEN', `Belum ada materi cocok “${q}”.
Coba kata kunci lain.`)
  const body = rows.map((m,i)=>item(i+1,m.title,[m.type_name,m.level,m.duration].filter(Boolean).join(' · '),`${WEB}/materi/${m.slug}`)).join('\n\n')
  return `${head('📚','Materi AKSPEN',needle?`Hasil untuk “${q}”`:'Materi terbaru')}

${body}${footer('Baca & kerjakan tesnya di web AKSPEN')}`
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
    '*Komunitas Aksara Pena Seluruh Indonesia*',
    'Belajar bahasa & kepenulisan/sastra,',
    'baca dan terbitkan novel member gratis.',
    '',
    `🌐 Web
│  ${WEB}`,
    `📚 Materi
│  ${WEB}/materi`,
    `🛠️ Tools
│  ${WEB}/tools`,
    `📖 Novel
│  ${WEB}/novel`,
    `⬇️ Aplikasi
│  ${WEB}/unduh`,
    '',
    'Ketik `.menu` buat daftar command.',
  ].join('\n'))
}

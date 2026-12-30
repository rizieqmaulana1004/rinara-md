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

// Hasil tools wajib bahasa manusia: kode dataset (V;ACT, PSS1S,
// PMI, gloss, korpus, dll) tidak pernah tampil ke member.
const KELAS = { noun:'kata benda', verb:'kata kerja', adjective:'kata sifat', adverb:'kata keterangan', pronoun:'kata ganti', preposition:'kata depan', conjunction:'kata penghubung', interjection:'kata seru', numeral:'kata bilangan', particle:'partikel' }
export function cleanText(v) {
  let t = String(v || '')
  t = t.replace(/\s*\([^)]*(?:;|PMI|frekuensi|korpus)[^)]*\)/gi, '')
  t = t.replace(/\b(?:V|N|ADJ|ADV|ACT|PASS|SG|PL|NEUT|DEF|ITER|APPL|CAUS|TR|FOC|PSS\dS)\b;?/g, '')
  t = t.replace(/Pasangan kata yang sering muncul bersama dalam korpus[^.]*\./gi, 'Pasangan kata yang sering muncul bersama.')
  t = t.replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim()
  return t
}
function cleanDetail(detail) {
  const out = []
  for (const part of String(detail || '').split(';')) {
    const i = part.indexOf(':')
    if (i < 1) continue
    const k = part.slice(0, i).trim().toLowerCase()
    let v = cleanText(part.slice(i + 1))
    if (!v) continue
    if (k === 'sinonim') out.push(`🟢 *Sinonim:* ${v}`)
    else if (k === 'antonim') out.push(`🔴 *Antonim:* ${v}`)
    else if (k === 'harfiah') out.push(`Arti harfiah: ${v}`)
    else if (k === 'kelas kata') out.push(`Kelas kata: ${KELAS[v.toLowerCase()] || v}`)
    else if (k === 'bahasa') out.push(`Bahasa: ${v}`)
    else if (k === 'asal') out.push(`Asal kata: ${v}`)
    else if (k === 'serapan') out.push(`Serapan: ${v}`)
    else if (k === 'karya contoh') out.push(`Muncul di karya: ${v}`)
    else if (k === 'kemunculan korpus klasik') out.push(`Muncul ${v.replace(/baris/i,'kali')} di karya klasik`)
    // kategori/gloss/korpus/frekuensi/PMI dan kunci teknis lain dibuang
  }
  return out
}
function formatKonjugasi(r) {
  const grup = { 'Kata kerja': [], 'Kata benda': [], 'Bentuk lain': [] }
  const seen = new Set()
  for (const m of String(r.detail || '').matchAll(/([^,()]+)\(([^)]+)\)/g)) {
    const bentuk = m[1].trim(), kode = m[2]
    if (!bentuk || seen.has(bentuk)) continue
    seen.add(bentuk)
    grup[kode.startsWith('V') ? 'Kata kerja' : kode.startsWith('N') ? 'Kata benda' : 'Bentuk lain'].push(bentuk)
  }
  if (!seen.size) return cleanText(r.meaning)
  return Object.entries(grup).filter(([,v])=>v.length)
    .map(([k,v])=>`*${k}:* ${v.join(', ')}`).join('\n')
}
export function formatEntries(title, q, results) {
  if (!results.length) return card(`${title} AKSPEN`, `“${q}” belum ditemukan.
Coba ejaan lain, atau jelajahi tools di web AKSPEN.`)
  const body = results.map((r,i)=>{
    const isKonj = r.type === 'konjugasi' || /\([VN];/.test(String(r.detail||''))
    const lines = isKonj ? [formatKonjugasi(r)] : [
      cleanText(r.meaning),
      r.example && `_Contoh: ${cleanText(r.example).slice(0,220)}_`,
      ...cleanDetail(r.detail)].filter(Boolean)
    return item(i+1, cleanText(r.term), '', lines.join('\n'))
  }).join('\n\n')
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

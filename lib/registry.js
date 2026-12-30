// Registry tools AKSPEN dinamis: bot membaca daftar tools web,
// tools baru di web otomatis muncul di .tools dan bisa dipakai
// lewat .tool <slug> <input> tanpa update kode bot.
//
// Fallback (audit: .tools/.tool jangan mati total saat API down):
//   1. cache segar (<10 menit) dipakai langsung
//   2. fetch gagal tapi ada cache lama -> cache lama (basi) dipakai
//   3. belum pernah berhasil fetch -> FALLBACK_TOOLS statis di
//      bawah (48 slug terakhir diketahui), fetch tetap dicoba
//      lagi di panggilan berikutnya
import { config } from '../config.js'
import { card, panel, cmd } from './ui.js'
import { shortForTool } from './aliases.js'

// slug|kategori|nama|kind|extra — cermin registry web terakhir.
const FALLBACK_RAW = `
tanya-ai|Belajar|Tanya AI|ai|tanya-ai
kbbi|Bahasa Indonesia|Cek KBBI & Kata Baku|entries|kosakata
tesaurus|Bahasa Indonesia|Tesaurus|entries|kosakata
kamus-bahasa|Bahasa Asing|Kamus Bahasa Dunia|entries|kosakata
translate|Bahasa Asing|Penerjemah|ai|translate
kosakata-sastra|Sastra|Kosakata Sastra|entries|kosakata
kamus-istilah|Kepenulisan|Kamus Istilah Kepenulisan|entries|istilah
cek-ejaan|Bahasa Indonesia|Cek Ejaan PUEBI/EYD|local|
hitung-kata|Kepenulisan|Hitung Kata & Cek Kata Berulang|local|
analisis-bab|Kepenulisan|Analisis Bab|ai|analisis
analisis-dialog|Kepenulisan|Analisis Dialog|ai|dialog
analisis-narasi|Kepenulisan|Analisis Narasi|ai|narasi
riwayat-analisis|Kepenulisan|Riwayat Analisis|session|
nama-tokoh|Kepenulisan|Generator Nama Tokoh|local|
prompt-latihan|Kepenulisan|Prompt Latihan|ai|prompt-latihan
cek-kemiripan|Kepenulisan|Cek Kemiripan Teks|local|
konsistensi-tokoh|Kepenulisan|Konsistensi Tokoh & Timeline|local|
plot-hole|Kepenulisan|Cek Plot Hole|local|
show-dont-tell|Kepenulisan|Show Don't Tell|local|
cek-pov|Kepenulisan|Cek POV|local|
judul-blurb|Kepenulisan|Judul, Logline & Blurb|ai|judul-blurb
outline-beat|Kepenulisan|Outline & Beat Sheet|ai|outline-beat
tata-bahasa|Bahasa Indonesia|Tata Bahasa & Imbuhan|local|
struktur-kalimat|Bahasa Indonesia|Struktur Kalimat SPOK|local|
idiom-peribahasa-majas|Sastra|Idiom, Peribahasa & Majas|entries|idiom
puisi|Sastra|Puisi, Pantun & Haiku|local|
fonetik-ipa|Bahasa Asing|Fonetik IPA|entries|ipa
konjugasi|Bahasa Asing|Konjugasi Kata Kerja|entries|konjugasi
tes-cefr|Belajar|Tes Level CEFR|session|
koreksi-kalimat|Bahasa Asing|Koreksi Kalimat|ai|koreksi-kalimat
flashcard-srs|Belajar|Flashcard SRS & Kosakata|session|
etimologi-keluarga-kata|Bahasa Indonesia|Etimologi & Keluarga Kata|entries|istilah
contoh-kalimat|Bahasa Indonesia|Contoh Kalimat|entries|kosakata
kolokasi-frekuensi|Bahasa Indonesia|Kolokasi & Frekuensi|entries|kolokasi
konkordansi-klasik|Sastra|Konkordansi Klasik|local|
perpustakaan-klasik|Sastra|Perpustakaan Klasik|local|
gaya-penulis-klasik|Sastra|Gaya Penulis Klasik|ai|gaya-penulis-klasik
bank-kutipan|Sastra|Bank Kutipan|local|
pacing-cliffhanger|Kepenulisan|Pacing & Cliffhanger|local|
suara-tokoh-dialog|Kepenulisan|Suara Tokoh & Dialog Tag|local|
sinopsis-pitch-query|Kepenulisan|Sinopsis, Pitch & Query|ai|sinopsis-pitch-query
riset-sitasi-pustaka|Belajar|Riset, Sitasi & Pustaka|ai|riset-sitasi-pustaka
kosakata-bacaan-flashcard|Belajar|Kosakata dari Bacaan|session|
kuis-pemahaman-teks|Belajar|Kuis Pemahaman Teks|ai|kuis-pemahaman-teks
false-friends-phrasal-irregular|Bahasa Asing|False Friends & Phrasal Verbs|local|
alfabet-aksara-transliterasi|Bahasa Asing|Alfabet, Aksara & Transliterasi|entries|aksara
linimasa-sastra|Sastra|Linimasa Sastra|local|
close-reading-klasik|Sastra|Close Reading Klasik|ai|close-reading-klasik
`.trim()
export const FALLBACK_TOOLS = FALLBACK_RAW.split('\n').map(line => {
  const [slug, category, name, kind, extra] = line.split('|')
  return { slug, category, name, desc: '', kind, ...(extra ? { extra } : {}),
    url: `${config.web}/tools/${slug}` }
})

let cache = { at: 0, tools: null, fallback: false }
export async function fetchRegistry(fetchFn = fetch) {
  if (cache.tools && Date.now() - cache.at < 10 * 60 * 1000) return cache.tools
  try {
    const res = await fetchFn(`${config.web}/api/v1/tools/registry`, {
      headers: { Accept: 'application/json', 'User-Agent': 'Rinara-MD/2.0' },
      signal: AbortSignal.timeout(20000),
    })
    if (!res.ok) throw new Error(`AKSPEN API HTTP ${res.status}`)
    const data = await res.json()
    if (!Array.isArray(data.tools) || !data.tools.length) throw new Error('registry kosong')
    cache = { at: Date.now(), tools: data.tools, fallback: false }
    return cache.tools
  } catch (e) {
    if (cache.tools) {
      console.error(`[rinara] registry gagal dimuat, pakai ${cache.fallback ? 'fallback statis' : 'cache lama'}: ${e.message}`)
      return cache.tools
    }
    console.error(`[rinara] registry gagal dimuat, pakai fallback statis: ${e.message}`)
    cache = { at: 0, tools: FALLBACK_TOOLS, fallback: true }
    return cache.tools
  }
}
export const registryIsFallback = () => cache.fallback
export function _resetRegistryCache() { cache = { at: 0, tools: null, fallback: false } }

export function formatRegistry(tools, { fallback = false } = {}) {
  const byCat = {}
  for (const t of tools) (byCat[t.category] ||= []).push(t)
  const parts = [card('Tools AKSPEN', [
    'Sama kayak web, otomatis terbaru.',
    'Ketik command pendeknya, mis. `.eja teks`.',
    ...(fallback ? ['', '⚠️ Daftar cadangan (web lagi tidak terjangkau).'] : []),
  ].join('\n'), '🔤')]
  for (const [cat, rows] of Object.entries(byCat))
    parts.push(panel('🔹', cat, rows.map(t => cmd(`.${shortForTool(t.slug)}`, t.name))))
  return parts.join('\n\n')
}

export function findTool(tools, slug) {
  return tools.find(t => t.slug === slug?.toLowerCase())
}

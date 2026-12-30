// Scrape info tanpa API key: BMKG, Wikipedia ID, lirik (lrclib +
// lyrics.com), Play Store, Halodoc, quotes anime (otakotaku),
// Pinterest. Pola endpoint dari PREM18 lib/scrapers, ditulis ulang
// bersih ESM tanpa dependensi (parse HTML pakai regex, bukan cheerio
// — remake tidak memasang cheerio).
//
// Semua fungsi async, hasil array/objek rapi, gagal = throw Error
// berbahasa Indonesia. Timeout 20 detik, UA browser — kecuali
// Wikipedia: Wikimedia menolak UA browser generik (429), jadi di sana
// dipakai UA deskriptif sesuai kebijakan mereka.
//
// Yang TIDAK ada di sini karena mati saat dites live 2026-12-30:
// JKT48 berita (Cloudflare challenge 403), Bukalapak search (406
// kosong, web + api), Simsimi chat (status 411 tanpa message),
// wallpaper besthdwallpaper (403 "Your request was blocked").
// BMKG: api.bmkg.go.id/public-data/* sudah 404, penggantinya JSON
// publik resmi data.bmkg.go.id/DataMKG/TEWS/*.json.

const UA_BROWSER =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const UA_WIKIPEDIA =
  'RinaraMD/2.0 (bot WhatsApp AKSPEN RUSA; https://akspenrusa.my.id) Node fetch'
const TIMEOUT_MS = 20_000

async function ambil(url, { label, headers = {}, ...opts } = {}) {
  let res
  try {
    res = await fetch(url, {
      ...opts,
      headers: { 'user-agent': UA_BROWSER, 'accept-language': 'id-ID,id;q=0.9,en;q=0.8', ...headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: 'follow',
    })
  } catch (e) {
    if (e.name === 'TimeoutError' || e.name === 'AbortError') {
      throw new Error(`${label} tidak merespons dalam 20 detik, coba lagi nanti.`)
    }
    throw new Error(`Gagal menghubungi ${label}: ${e.message}`)
  }
  if (!res.ok) throw new Error(`${label} membalas error HTTP ${res.status}, coba lagi nanti.`)
  return res
}

async function ambilJson(url, opts) {
  const res = await ambil(url, opts)
  try {
    return await res.json()
  } catch {
    throw new Error(`${opts.label} membalas data yang tidak bisa dibaca.`)
  }
}

async function ambilTeks(url, opts) {
  const res = await ambil(url, opts)
  return res.text()
}

function wajibQuery(query, label) {
  const q = String(query ?? '').trim()
  if (!q) throw new Error(`Kata kunci ${label} tidak boleh kosong.`)
  return q
}

const ENTITAS = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
function decodeEntitas(s) {
  return String(s ?? '')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, nama) => ENTITAS[nama.toLowerCase()] ?? m)
}

// HTML -> teks polos: <br> dan penutup blok jadi baris baru.
function teksPolos(html) {
  return decodeEntitas(
    String(html ?? '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

const rapikan = (s) => teksPolos(s).replace(/\s+/g, ' ').trim()
const cocok = (html, regex) => html.match(regex)?.[1] ?? null

// ---------------------------------------------------------------- BMKG

const BMKG_BASE = 'https://data.bmkg.go.id/DataMKG/TEWS'

function formatGempa(g) {
  const [lat, lon] = String(g.Coordinates ?? '').split(',').map(Number)
  return {
    tanggal: g.Tanggal ?? null,
    jam: g.Jam ?? null,
    waktuUtc: g.DateTime ?? null,
    magnitudo: g.Magnitude != null ? Number(g.Magnitude) : null,
    kedalaman: g.Kedalaman ?? null,
    wilayah: g.Wilayah ?? null,
    lintang: g.Lintang ?? null,
    bujur: g.Bujur ?? null,
    koordinat: Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : null,
    potensi: g.Potensi ?? null,
    dirasakan: g.Dirasakan ?? null,
    shakemap: g.Shakemap ? `${BMKG_BASE}/${g.Shakemap}` : null,
  }
}

// Gempa terbaru yang dirasakan (satu kejadian paling akhir).
export async function gempaTerbaru() {
  const data = await ambilJson(`${BMKG_BASE}/autogempa.json`, { label: 'BMKG' })
  const g = data?.Infogempa?.gempa
  if (!g) throw new Error('Data gempa terbaru dari BMKG sedang kosong.')
  return formatGempa(g)
}

// Daftar gempa M5+ terkini.
export async function gempaTerkini(limit = 10) {
  const data = await ambilJson(`${BMKG_BASE}/gempaterkini.json`, { label: 'BMKG' })
  const list = data?.Infogempa?.gempa
  if (!Array.isArray(list) || !list.length) throw new Error('Data gempa terkini dari BMKG sedang kosong.')
  return list.slice(0, limit).map(formatGempa)
}

// Daftar gempa yang dirasakan masyarakat.
export async function gempaDirasakan(limit = 10) {
  const data = await ambilJson(`${BMKG_BASE}/gempadirasakan.json`, { label: 'BMKG' })
  const list = data?.Infogempa?.gempa
  if (!Array.isArray(list) || !list.length) throw new Error('Data gempa dirasakan dari BMKG sedang kosong.')
  return list.slice(0, limit).map(formatGempa)
}

// ----------------------------------------------------------- Wikipedia

const WIKI_HEADERS = { 'user-agent': UA_WIKIPEDIA }

// Cari artikel Wikipedia bahasa Indonesia.
export async function cariWikipedia(query, limit = 5) {
  const q = wajibQuery(query, 'Wikipedia')
  const url =
    'https://id.wikipedia.org/w/api.php?action=query&list=search&format=json' +
    `&srlimit=${limit}&srsearch=${encodeURIComponent(q)}`
  const data = await ambilJson(url, { label: 'Wikipedia', headers: WIKI_HEADERS })
  const hasil = data?.query?.search
  if (!Array.isArray(hasil) || !hasil.length) {
    throw new Error(`Tidak ada artikel Wikipedia yang cocok dengan "${q}".`)
  }
  return hasil.map((h) => ({
    judul: h.title,
    cuplikan: rapikan(h.snippet),
    url: `https://id.wikipedia.org/wiki/${encodeURIComponent(h.title.replace(/ /g, '_'))}`,
  }))
}

// Ringkasan satu artikel Wikipedia bahasa Indonesia berdasarkan judul.
export async function ringkasanWikipedia(judul) {
  const j = wajibQuery(judul, 'Wikipedia')
  const url = `https://id.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(j.replace(/ /g, '_'))}`
  let data
  try {
    data = await ambilJson(url, { label: 'Wikipedia', headers: WIKI_HEADERS })
  } catch (e) {
    if (/HTTP 404/.test(e.message)) throw new Error(`Artikel Wikipedia "${j}" tidak ditemukan.`)
    throw e
  }
  if (!data?.extract) throw new Error(`Artikel Wikipedia "${j}" tidak punya ringkasan.`)
  return {
    judul: data.title,
    deskripsi: data.description ?? null,
    ringkasan: data.extract,
    gambar: data.thumbnail?.source ?? data.originalimage?.source ?? null,
    url: data.content_urls?.desktop?.page ?? `https://id.wikipedia.org/wiki/${encodeURIComponent(j.replace(/ /g, '_'))}`,
  }
}

// ---------------------------------------------------------------- Lirik

// Cari lirik di lrclib.net; hasil sudah termasuk teks lirik polos.
export async function cariLirik(query, limit = 5) {
  const q = wajibQuery(query, 'lirik')
  const data = await ambilJson(`https://lrclib.net/api/search?q=${encodeURIComponent(q)}`, { label: 'LRCLIB' })
  if (!Array.isArray(data) || !data.length) throw new Error(`Lirik untuk "${q}" tidak ditemukan.`)
  return data.slice(0, limit).map((t) => ({
    judul: t.trackName ?? t.name ?? null,
    artis: t.artistName ?? null,
    album: t.albumName ?? null,
    durasiDetik: t.duration ?? null,
    instrumental: Boolean(t.instrumental),
    lirik: t.plainLyrics ?? null,
    lirikSinkron: t.syncedLyrics ?? null,
  }))
}

// Cari lirik di lyrics.com; hasil daftar, ambil teksnya pakai
// ambilLirikLyricsCom(url).
export async function cariLirikLyricsCom(query, limit = 10) {
  const q = wajibQuery(query, 'lirik')
  const html = await ambilTeks(`https://www.lyrics.com/lyrics/${encodeURIComponent(q)}`, { label: 'Lyrics.com' })
  const hasil = []
  const terlihat = new Set()
  for (const m of html.matchAll(/href="(\/lyric-lf\/(\d+)\/([^"/]+)\/([^"]+))"/g)) {
    if (terlihat.has(m[2])) continue
    terlihat.add(m[2])
    hasil.push({
      judul: decodeURIComponent(m[4].replace(/\+/g, ' ')),
      artis: decodeURIComponent(m[3].replace(/\+/g, ' ')),
      url: `https://www.lyrics.com${m[1]}`,
    })
    if (hasil.length >= limit) break
  }
  if (!hasil.length) throw new Error(`Lirik untuk "${q}" tidak ditemukan di Lyrics.com.`)
  return hasil
}

// Ambil teks lirik dari halaman lyrics.com (url dari cariLirikLyricsCom).
export async function ambilLirikLyricsCom(url) {
  const u = String(url ?? '').trim()
  if (!/^https:\/\/www\.lyrics\.com\/lyric/.test(u)) {
    throw new Error('URL lirik harus dari lyrics.com, ambil dari hasil pencarian lirik.')
  }
  const html = await ambilTeks(u, { label: 'Lyrics.com' })
  const badan = cocok(html, /id="lyric-body-text"[^>]*>([\s\S]*?)<\/div>/)
  const lirik = badan ? teksPolos(badan) : ''
  if (!lirik) throw new Error('Teks lirik di halaman itu tidak ditemukan.')
  return { url: u, lirik }
}

// ----------------------------------------------------------- Play Store

// Cari aplikasi di Google Play Store (hl=id, gl=ID).
export async function cariPlayStore(query, limit = 10) {
  const q = wajibQuery(query, 'Play Store')
  const html = await ambilTeks(
    `https://play.google.com/store/search?q=${encodeURIComponent(q)}&c=apps&hl=id&gl=ID`,
    { label: 'Play Store' },
  )
  const hasil = []
  const terlihat = new Set()
  // Tiap hasil diawali anchor ke /store/apps/details?id=...; isinya
  // (nama, developer, ikon, rating) ada sesudah anchor itu.
  const anchor = /href="\/store\/apps\/details\?id=([\w.]+)"/g
  const posisi = [...html.matchAll(anchor)]
  for (let i = 0; i < posisi.length && hasil.length < limit; i++) {
    const id = posisi[i][1]
    if (terlihat.has(id)) continue
    const potongan = html.slice(posisi[i].index, posisi[i + 1]?.index ?? posisi[i].index + 6000)
    // Kartu besar hasil pertama pakai kelas vWM94c/LbQbAe, daftar
    // berikutnya DdYX5/wMUdtb.
    const nama = rapikan(cocok(potongan, /class="DdYX5"[^>]*>([^<]+)</) ?? cocok(potongan, /class="vWM94c"[^>]*>([^<]+)</) ?? '')
    if (!nama) continue
    terlihat.add(id)
    const developer = rapikan(
      cocok(potongan, /class="wMUdtb"[^>]*>([^<]+)</) ?? cocok(potongan, /class="LbQbAe"[^>]*>([^<]+)</) ?? '',
    )
    const ikon =
      cocok(potongan, /class="T75of stzEZd"[^>]*src="([^"]+)"/) ??
      cocok(potongan, /<img src="(https:\/\/play-lh\.googleusercontent\.com\/[^"]+)"[^>]*class="T75of (?:stzEZd|bzqKMd)"/) ??
      cocok(potongan, /<img src="(https:\/\/play-lh\.googleusercontent\.com\/[^"]+=s64[^"]*)"/)
    const rating =
      cocok(potongan, /class="w2kbF"[^>]*>([^<]+)</) ??
      cocok(potongan, /aria-label="Diberi rating ([\d.,]+) bintang/)
    hasil.push({
      nama,
      developer: developer || null,
      rating: rating ? Number(rating.replace(',', '.')) : null,
      ikon: ikon ? decodeEntitas(ikon) : null,
      url: `https://play.google.com/store/apps/details?id=${id}&hl=id`,
    })
  }
  if (!hasil.length) throw new Error(`Tidak ada aplikasi Play Store yang cocok dengan "${q}".`)
  return hasil
}

// -------------------------------------------------------------- Halodoc

// Cari artikel kesehatan Halodoc.
export async function cariHalodocArtikel(query, limit = 10) {
  const q = wajibQuery(query, 'Halodoc')
  const html = await ambilTeks(`https://www.halodoc.com/artikel/search/${encodeURIComponent(q)}`, { label: 'Halodoc' })
  const hasil = []
  for (const kartu of html.split('<magneto-card').slice(1)) {
    const tautan = kartu.match(/<header[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/)
    if (!tautan) continue
    hasil.push({
      judul: rapikan(tautan[2]),
      deskripsi: rapikan(cocok(kartu, /class="description"[^>]*>([\s\S]*?)<\/p>/) ?? '') || null,
      gambar: cocok(kartu, /class="hd-base-image-mapper__img" src="([^"]+)"/),
      url: `https://www.halodoc.com${tautan[1]}`,
    })
    if (hasil.length >= limit) break
  }
  if (!hasil.length) throw new Error(`Tidak ada artikel Halodoc yang cocok dengan "${q}".`)
  return hasil
}

// Cari obat & vitamin Halodoc. Kartu produknya tidak punya href
// (klik ditangani JS), jadi url dikembalikan null, id produk disertakan.
export async function cariHalodocObat(query, limit = 10) {
  const q = wajibQuery(query, 'Halodoc')
  const html = await ambilTeks(
    `https://www.halodoc.com/obat-dan-vitamin/search/${encodeURIComponent(q)}`,
    { label: 'Halodoc' },
  )
  const hasil = []
  for (const kartu of html.split('data-product-id="').slice(1)) {
    const judul = rapikan(cocok(kartu, /hd-base-product-search-card__title"[^>]*>([\s\S]*?)<\/p>/) ?? '')
    if (!judul) continue
    hasil.push({
      id: cocok(kartu, /^([0-9a-f-]{36})"/),
      judul,
      keterangan: rapikan(cocok(kartu, /hd-base-product-search-card__subtitle"[^>]*>([\s\S]*?)<\/p>/) ?? '') || null,
      harga: rapikan(cocok(kartu, /hd-base-product-search-card__price[^"]*"[^>]*>([\s\S]*?)<\/p>/) ?? '') || null,
      gambar: cocok(kartu, /class="hd-base-image-mapper__img" src="([^"]+)"/),
      url: null,
    })
    if (hasil.length >= limit) break
  }
  if (!hasil.length) throw new Error(`Tidak ada obat Halodoc yang cocok dengan "${q}".`)
  return hasil
}

// --------------------------------------------------------- Quotes anime

// Quotes anime dari otakotaku.com. Tanpa argumen: halaman acak.
export async function quotesAnime(halaman = Math.floor(Math.random() * 184) + 1) {
  const html = await ambilTeks(`https://otakotaku.com/quote/feed/${halaman}`, { label: 'Otak Otaku' })
  const hasil = []
  for (const kartu of html.split('class="kotodama-list"').slice(1)) {
    const quote = rapikan(cocok(kartu, /class="quote"[^>]*>([\s\S]*?)<\/div>/) ?? '')
    if (!quote) continue
    hasil.push({
      quote,
      karakter: rapikan(cocok(kartu, /class="char-name"[^>]*>([\s\S]*?)<\/div>/) ?? '') || null,
      anime: rapikan(cocok(kartu, /class="anime-title"[^>]*>([\s\S]*?)<\/div>/) ?? '') || null,
      episode: rapikan(cocok(kartu, /class="meta"[^>]*>([\s\S]*?)<\/div>/) ?? '') || null,
      gambar: cocok(kartu, /<img data-src="([^"]+)"/),
      url: cocok(kartu, /href="(https:\/\/otakotaku\.com\/quote\/view\/[^"]+)"/),
    })
  }
  if (!hasil.length) throw new Error('Quotes anime sedang tidak bisa diambil, coba lagi nanti.')
  return hasil
}

// ------------------------------------------------------------ Pinterest

// Cari pin Pinterest (gambar ukuran original).
export async function cariPinterest(query, limit = 10) {
  const q = wajibQuery(query, 'Pinterest')
  const params = new URLSearchParams({
    source_url: `/search/pins/?q=${q}`,
    data: JSON.stringify({
      options: { isPrefetch: false, query: q, scope: 'pins', no_fetch_context_on_resource: false },
      context: {},
    }),
  })
  const data = await ambilJson(`https://www.pinterest.com/resource/BaseSearchResource/get/?${params}`, {
    label: 'Pinterest',
    headers: { 'x-pinterest-pws-handler': 'www/search/[scope].js', 'x-requested-with': 'XMLHttpRequest' },
  })
  const pins = data?.resource_response?.data?.results
  if (!Array.isArray(pins)) throw new Error('Pinterest membalas data yang tidak bisa dibaca.')
  const hasil = pins
    .filter((p) => p?.images?.orig?.url)
    .slice(0, limit)
    .map((p) => ({
      judul: p.grid_title || p.title || null,
      gambar: p.images.orig.url,
      lebar: p.images.orig.width ?? null,
      tinggi: p.images.orig.height ?? null,
      pengunggah: p.pinner?.username ?? null,
      namaPengunggah: p.pinner?.full_name ?? null,
      pengikut: p.pinner?.follower_count ?? null,
      url: `https://www.pinterest.com/pin/${p.id}/`,
    }))
  if (!hasil.length) throw new Error(`Tidak ada pin Pinterest yang cocok dengan "${q}".`)
  return hasil
}

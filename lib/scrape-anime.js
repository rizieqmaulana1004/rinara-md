// Scrape anime/manga TANPA API key: hanya search / info / jadwal.
// TIDAK ada link download/streaming episode atau chapter bajakan;
// yang dikembalikan cuma metadata + link halaman info judulnya.
//
// Sumber (dites live 2026-12-30 dari VM):
// - Komiku     : https://komiku.to/api/search (api.komiku.id lama mati,
//                socket error/timeout; komiku.id sekarang redirect ke .to)
// - Otakudesu  : https://otakudesu.host (otakudesu.cloud 523 origin mati,
//                otakudesu.blog redirect ke .host). Search jalan;
//                halaman detail/home/jadwal kena Cloudflare 403 dari IP VM,
//                jadi otakudesuInfo bisa throw di sebagian jaringan.
// - Kusonime   : https://kusonime.com search + terbaru
// - AniList    : GraphQL publik https://graphql.anilist.co (tanpa key).
//                Dari IP VM dibalas 403 "Your request was blocked.",
//                endpoint-nya sendiri publik; tes lagi dari jaringan bot.
// - Blue Archive: https://api.ennead.cc/buruaka (info karakter, tanpa key)
// - Alight Motion: og:title/og:description/og:image link preset
//                (alight.link -> alightcreative.com/am/share/...)
//
// Semua fungsi async, timeout 20 detik, UA browser, error Bahasa Indonesia.

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
const TIMEOUT_MS = 20_000

const KOMIKU = 'https://komiku.to'
const OTAKUDESU = 'https://otakudesu.host'
const KUSONIME = 'https://kusonime.com'
const ANILIST = 'https://graphql.anilist.co'
const BURUAKA = 'https://api.ennead.cc/buruaka'

// ---------- helper umum ----------
function wajibQuery(query, label = 'Kata kunci') {
  const q = String(query ?? '').trim()
  if (!q) throw new Error(`${label} wajib diisi.`)
  return q
}
const clampLimit = (limit, maks = 25) =>
  Math.min(maks, Math.max(1, parseInt(limit, 10) || 10))

async function ambil(url, { label, method = 'GET', body, headers = {} } = {}) {
  let res
  try {
    res = await fetch(url, {
      method,
      body,
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        'User-Agent': UA,
        Accept: 'text/html,application/json,*/*',
        'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
        ...headers,
      },
    })
  } catch (e) {
    if (e?.name === 'TimeoutError' || e?.name === 'AbortError')
      throw new Error(`${label} tidak merespons dalam 20 detik, coba lagi nanti.`)
    throw new Error(`Gagal menghubungi ${label}: ${e?.cause?.code || e?.message || 'jaringan error'}.`)
  }
  const text = await res.text().catch(() => '')
  if (!res.ok) {
    if (res.status === 403 && /attention required|just a moment|cloudflare/i.test(text))
      throw new Error(`${label} memblokir permintaan bot (Cloudflare 403), coba lagi nanti.`)
    if (res.status === 404) throw new Error(`${label}: data tidak ditemukan (404).`)
    if (res.status === 429) throw new Error(`${label} membatasi permintaan (429), tunggu sebentar lalu coba lagi.`)
    throw new Error(`${label} membalas error ${res.status}.`)
  }
  return { res, text }
}

async function ambilJson(url, opts) {
  const { text } = await ambil(url, {
    ...opts,
    headers: { Accept: 'application/json', ...(opts?.headers || {}) },
  })
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`${opts.label} membalas data yang tidak bisa dibaca.`)
  }
}

const decodeEntities = (s) =>
  String(s ?? '')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')

const stripTags = (s) =>
  decodeEntities(String(s ?? '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()

function metaContent(html, property) {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${property}["'][^>]*content=["']([^"']*)["']` +
      `|<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${property}["']`,
    'i',
  )
  const m = String(html).match(re)
  return m ? decodeEntities(m[1] ?? m[2] ?? '').trim() : ''
}

// ---------- Komiku (search + info judul) ----------
export async function komikuSearch(query, { limit = 10 } = {}) {
  const q = wajibQuery(query)
  const data = await ambilJson(
    `${KOMIKU}/api/search?q=${encodeURIComponent(q)}&per_page=${clampLimit(limit)}`,
    { label: 'Komiku', headers: { Referer: `${KOMIKU}/search` } },
  )
  const items = Array.isArray(data?.items) ? data.items : []
  return items.map((it) => ({
    title: it.title || '',
    slug: it.slug || '',
    type: it.type?.name || '',
    status: it.status?.name || '',
    genres: (it.genres || []).map((g) => g.name).filter(Boolean),
    rating: it.stats?.rating_avg ?? null,
    chapterCount: it.stats?.chapter_count ?? null,
    // Nomor chapter terbaru saja (info), bukan link baca/download.
    latestChapter: it.latest_chapter?.number ?? null,
    thumbnail:
      it.thumbnail?.variants?.[Object.keys(it.thumbnail?.variants || {})[0]] || '',
    url: it.slug ? `${KOMIKU}/manga/${it.slug}` : '',
  }))
}

export async function komikuInfo(slugOrUrl) {
  const raw = wajibQuery(slugOrUrl, 'Slug atau link Komiku')
  let slug = raw
  if (/^https?:\/\//i.test(raw)) {
    let u
    try {
      u = new URL(raw)
    } catch {
      throw new Error('Link Komiku tidak valid.')
    }
    if (!/(^|\.)komiku\.(to|id|org)$/i.test(u.hostname))
      throw new Error('Link harus dari komiku.to.')
    slug = u.pathname.replace(/^\/manga\//, '').replace(/\/+$/, '')
  }
  if (!/^[a-z0-9-]+$/i.test(slug)) throw new Error('Slug Komiku tidak valid.')
  const { text } = await ambil(`${KOMIKU}/manga/${slug}`, { label: 'Komiku' })
  const title = metaContent(text, 'og:title').replace(/^Komik\s+/i, '').replace(/\s*-\s*Komiku$/i, '')
  if (!title) throw new Error('Info komik tidak ditemukan di Komiku.')
  return {
    title,
    slug,
    description: metaContent(text, 'og:description'),
    thumbnail: metaContent(text, 'og:image'),
    url: `${KOMIKU}/manga/${slug}`,
  }
}

// ---------- Otakudesu (search + info judul) ----------
function parseOtakudesuSearch(html, limit) {
  const hasil = []
  const blok = String(html).split(/<li[^>]*style=['"]list-style:none;?['"][^>]*>/i).slice(1)
  for (const b of blok) {
    const link = b.match(/<h2>\s*<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i)
    if (!link) continue
    const sets = [...b.matchAll(/<div class=["']set["']>([\s\S]*?)<\/div>/gi)].map((m) => m[1])
    const ambilSet = (label) => {
      const s = sets.find((x) => new RegExp(`<b>${label}</b>`, 'i').test(x))
      return s ? stripTags(s.replace(new RegExp(`<b>${label}</b>\\s*:`, 'i'), '')) : ''
    }
    const genreSet = sets.find((x) => /<b>Genres<\/b>/i.test(x)) || ''
    hasil.push({
      title: stripTags(link[2]),
      url: decodeEntities(link[1]),
      thumbnail: decodeEntities((b.match(/<img[^>]+src=["']([^"']+)["']/i) || [])[1] || ''),
      genres: [...genreSet.matchAll(/<a[^>]*>([\s\S]*?)<\/a>/gi)].map((m) => stripTags(m[1])).filter(Boolean),
      status: ambilSet('Status'),
      rating: ambilSet('Rating') || null,
    })
    if (hasil.length >= limit) break
  }
  return hasil
}

export async function otakudesuSearch(query, { limit = 10 } = {}) {
  const q = wajibQuery(query)
  const { text } = await ambil(
    `${OTAKUDESU}/?s=${encodeURIComponent(q)}&post_type=anime`,
    { label: 'Otakudesu' },
  )
  return parseOtakudesuSearch(text, clampLimit(limit))
}

// Info judul dari halaman /anime/<slug>/ — tanpa daftar link episode.
export async function otakudesuInfo(url) {
  const raw = wajibQuery(url, 'Link Otakudesu')
  let u
  try {
    u = new URL(raw)
  } catch {
    throw new Error('Link Otakudesu tidak valid.')
  }
  if (!/(^|\.)otakudesu\.[a-z]+$/i.test(u.hostname) || !/^\/anime\//i.test(u.pathname))
    throw new Error('Link harus halaman anime Otakudesu, contoh: https://otakudesu.host/anime/<slug>/')
  const { text } = await ambil(`${OTAKUDESU}${u.pathname}`, { label: 'Otakudesu' })
  const info = {}
  for (const m of text.matchAll(/<p>\s*<span>\s*<b>([^<]+)<\/b>\s*:\s*([\s\S]*?)<\/span>\s*<\/p>/gi))
    info[stripTags(m[1]).toLowerCase()] = stripTags(m[2])
  if (!info.judul && !info.japanese)
    throw new Error('Info anime tidak ditemukan di halaman Otakudesu itu.')
  const sinopsis = (text.match(/<div class=["']sinopc["']>([\s\S]*?)<\/div>/i) || [])[1]
  return {
    title: info.judul || '',
    japaneseTitle: info.japanese || '',
    score: info.skor || null,
    producer: info.produser || '',
    type: info.tipe || '',
    status: info.status || '',
    totalEpisodes: info['total episode'] || '',
    duration: info.durasi || '',
    releaseDate: info['tanggal rilis'] || '',
    studio: info.studio || '',
    genres: info.genre ? info.genre.split(',').map((g) => g.trim()).filter(Boolean) : [],
    synopsis: sinopsis ? stripTags(sinopsis) : '',
    thumbnail: decodeEntities(
      (text.match(/<div class=["']fotoanime["']>[\s\S]*?<img[^>]+src=["']([^"']+)["']/i) || [])[1] ||
        metaContent(text, 'og:image'),
    ),
    url: `${OTAKUDESU}${u.pathname}`,
  }
}

// ---------- Kusonime (search + terbaru) ----------
function parseKusonime(html, limit) {
  const hasil = []
  const blok = String(html).split(/<div class=['"]detpost['"]>/i).slice(1)
  for (const b of blok) {
    const link = b.match(/<h2[^>]*>\s*<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i)
    if (!link) continue
    const genreP = (b.match(/<p>(?:(?!<\/p>)[\s\S])*?Genre([\s\S]*?)<\/p>/i) || [])[1] || ''
    hasil.push({
      title: stripTags(link[2]),
      url: decodeEntities(link[1]),
      thumbnail: decodeEntities(
        (b.match(/<div class=["']thumbz["']>\s*<img[^>]+src=["']([^"']+)["']/i) || [])[1] || '',
      ),
      genres: [...genreP.matchAll(/<a[^>]*>([\s\S]*?)<\/a>/gi)].map((m) => stripTags(m[1])).filter(Boolean),
      released: stripTags((b.match(/Released on\s*([^<]+)/i) || [])[1] || ''),
    })
    if (hasil.length >= limit) break
  }
  return hasil
}

export async function kusonimeSearch(query, { limit = 10 } = {}) {
  const q = wajibQuery(query)
  const { text } = await ambil(`${KUSONIME}/?s=${encodeURIComponent(q)}`, { label: 'Kusonime' })
  return parseKusonime(text, clampLimit(limit))
}

export async function kusonimeTerbaru({ limit = 10 } = {}) {
  const { text } = await ambil(`${KUSONIME}/`, { label: 'Kusonime' })
  return parseKusonime(text, clampLimit(limit))
}

// ---------- AniList (GraphQL publik, tanpa key) ----------
async function anilistQuery(query, variables) {
  const data = await ambilJson(ANILIST, {
    label: 'AniList',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  if (data?.errors?.length)
    throw new Error(`AniList error: ${data.errors[0]?.message || 'permintaan ditolak'}.`)
  return data?.data
}

const ANILIST_FIELDS = `
  id
  title { romaji english native }
  format status episodes chapters volumes duration
  averageScore popularity
  genres
  season seasonYear
  startDate { year month day }
  nextAiringEpisode { episode airingAt }
  coverImage { large }
  siteUrl
  description(asHtml: false)
`

export async function anilistSearch(query, { type = 'ANIME', limit = 10 } = {}) {
  const q = wajibQuery(query)
  const tipe = String(type).toUpperCase()
  if (!['ANIME', 'MANGA'].includes(tipe))
    throw new Error('Tipe AniList harus ANIME atau MANGA.')
  const data = await anilistQuery(
    `query ($search: String, $type: MediaType, $perPage: Int) {
       Page(perPage: $perPage) {
         media(search: $search, type: $type, sort: SEARCH_MATCH) { ${ANILIST_FIELDS} }
       }
     }`,
    { search: q, type: tipe, perPage: clampLimit(limit) },
  )
  return (data?.Page?.media || []).map((m) => ({
    id: m.id,
    title: m.title?.english || m.title?.romaji || '',
    romaji: m.title?.romaji || '',
    native: m.title?.native || '',
    type: tipe,
    format: m.format || '',
    status: m.status || '',
    episodes: m.episodes ?? null,
    chapters: m.chapters ?? null,
    volumes: m.volumes ?? null,
    durationMinutes: m.duration ?? null,
    score: m.averageScore ?? null,
    popularity: m.popularity ?? null,
    genres: m.genres || [],
    season: m.season ? `${m.season} ${m.seasonYear || ''}`.trim() : '',
    startDate: m.startDate?.year
      ? [m.startDate.year, m.startDate.month, m.startDate.day].filter(Boolean).join('-')
      : '',
    nextEpisode: m.nextAiringEpisode
      ? {
          episode: m.nextAiringEpisode.episode,
          airingAt: new Date(m.nextAiringEpisode.airingAt * 1000).toISOString(),
        }
      : null,
    description: stripTags(m.description || ''),
    thumbnail: m.coverImage?.large || '',
    url: m.siteUrl || '',
  }))
}

export const anilistSearchAnime = (query, opts) =>
  anilistSearch(query, { ...opts, type: 'ANIME' })
export const anilistSearchManga = (query, opts) =>
  anilistSearch(query, { ...opts, type: 'MANGA' })

// Jadwal tayang anime hari ini (WIB) dari AniList.
export async function anilistJadwalHariIni({ limit = 20 } = {}) {
  // Tanggal hari ini menurut WIB, lalu awal harinya dalam epoch detik
  // (WIB = UTC+7, tanpa DST), tidak tergantung timezone server.
  const bagian = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .formatToParts(new Date())
      .map((p) => [p.type, Number(p.value)]),
  )
  const mulai =
    Math.floor(Date.UTC(bagian.year, bagian.month - 1, bagian.day) / 1000) - 7 * 3600
  const data = await anilistQuery(
    `query ($mulai: Int, $selesai: Int, $perPage: Int) {
       Page(perPage: $perPage) {
         airingSchedules(airingAt_greater: $mulai, airingAt_lesser: $selesai, sort: TIME) {
           episode airingAt
           media { id title { romaji english } format averageScore coverImage { large } siteUrl }
         }
       }
     }`,
    { mulai, selesai: mulai + 86400, perPage: clampLimit(limit, 50) },
  )
  return (data?.Page?.airingSchedules || []).map((s) => ({
    title: s.media?.title?.english || s.media?.title?.romaji || '',
    episode: s.episode,
    airingAt: new Date(s.airingAt * 1000).toISOString(),
    airingWib: new Date(s.airingAt * 1000).toLocaleString('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
    }),
    format: s.media?.format || '',
    score: s.media?.averageScore ?? null,
    thumbnail: s.media?.coverImage?.large || '',
    url: s.media?.siteUrl || '',
  }))
}

// ---------- Blue Archive (info karakter) ----------
export async function blueArchiveSearch(query, { limit = 10 } = {}) {
  const q = wajibQuery(query, 'Nama karakter Blue Archive').toLowerCase()
  const data = await ambilJson(`${BURUAKA}/character`, { label: 'Blue Archive' })
  const list = Array.isArray(data) ? data : []
  return list
    .filter((c) => String(c.name || '').toLowerCase().includes(q))
    .slice(0, clampLimit(limit))
    .map((c) => ({
      id: c.id,
      name: c.name || '',
      rarity: c.rarity || '',
      baseStar: c.baseStar ?? null,
      school: c.school || '',
      role: c.role || '',
      position: c.position || '',
      weaponType: c.weaponType || '',
      armorType: c.armorType || '',
      bulletType: c.bulletType || '',
      profile: String(c.profile || '').trim(),
    }))
}

export async function blueArchiveInfo(name) {
  const nama = wajibQuery(name, 'Nama karakter Blue Archive')
  let data
  try {
    data = await ambilJson(`${BURUAKA}/character/${encodeURIComponent(nama.toLowerCase())}`, {
      label: 'Blue Archive',
    })
  } catch (e) {
    if (!/tidak ditemukan/.test(e.message)) throw e
    const cocok = await blueArchiveSearch(nama, { limit: 1 })
    if (!cocok.length)
      throw new Error(`Karakter Blue Archive "${nama}" tidak ditemukan.`)
    data = await ambilJson(
      `${BURUAKA}/character/${encodeURIComponent(cocok[0].name.toLowerCase())}`,
      { label: 'Blue Archive' },
    )
  }
  const c = data?.character || {}
  const info = data?.info || {}
  if (!c.name) throw new Error(`Karakter Blue Archive "${nama}" tidak ditemukan.`)
  return {
    id: data.id,
    name: c.name,
    fullname: c.fullname || c.name,
    rarity: c.rarity || '',
    baseStar: c.baseStar ?? null,
    school: info.school || '',
    club: info.club || '',
    schoolYear: info.schoolYear || '',
    age: info.age || '',
    birthDate: info.birthDate || '',
    height: info.height || '',
    artist: info.artist || '',
    voiceActor: info.voiceActor || '',
    role: c.role || '',
    position: c.position || '',
    squadType: c.squadType || '',
    weaponType: c.weaponType || '',
    armorType: c.armorType || '',
    bulletType: c.bulletType || '',
    profile: String(c.profile || '').trim(),
    isReleased: data.isReleased ?? null,
    isPlayable: data.isPlayable ?? null,
  }
}

// ---------- Alight Motion (info preset dari link) ----------
export async function alightMotionInfo(url) {
  const raw = wajibQuery(url, 'Link preset Alight Motion')
  let u
  try {
    u = new URL(raw)
  } catch {
    throw new Error('Link Alight Motion tidak valid.')
  }
  const hostOk =
    /(^|\.)alight\.link$/i.test(u.hostname) ||
    (/(^|\.)alightcreative\.com$/i.test(u.hostname) && /^\/am\/share\//i.test(u.pathname))
  if (!hostOk)
    throw new Error('Link harus preset Alight Motion (alight.link atau alightcreative.com/am/share/...).')
  const { res, text } = await ambil(raw, {
    label: 'Alight Motion',
    headers: { Referer: 'https://alight.link' },
  })
  const title = metaContent(text, 'og:title')
  if (!title) throw new Error('Info preset tidak ditemukan, link mungkin sudah mati.')
  const description = metaContent(text, 'og:description')
  const paket = description.match(/contains\s+(\d+)\s+projects?,\s*total\s+([\d.]+\s*\w+)/i)
  return {
    title,
    description,
    projectCount: paket ? parseInt(paket[1], 10) : null,
    totalSize: paket ? paket[2] : '',
    thumbnail: metaContent(text, 'og:image'),
    url: res.url,
  }
}

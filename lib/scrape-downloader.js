// Downloader tanpa API key: scrape endpoint publik tiap platform.
// Semua fungsi async, hasil seragam:
//   { source, title, author, thumbnail, duration, medias: [{ type, url, quality }] }
// type: 'video' | 'audio' | 'image' | 'file'. duration detik atau null.
// Gagal -> throw Error pesan Bahasa Indonesia.
//
// Sumber per platform (semua dites live 2026-12-30):
//   TikTok     tikwm.com/api
//   YouTube    Innertube player (client ANDROID_VR, fallback IOS).
//              savetube (media.savetube.me) mati dari server ini:
//              koneksi ditutup tanpa balasan, jadi tidak dipakai.
//   IG/FB      snapsave.app/action.php (respons packed-JS di-decode).
//              fdown.net kena Cloudflare challenge 403, tidak dipakai.
//   MediaFire  scrape halaman file (tombol downloadButton)
//   GDrive     drive.usercontent.google.com confirm=t (+ export Docs)
//   SoundCloud hydration halaman track + resolve transcoding;
//              client_id publik diambil runtime dari halaman, bukan hardcode
//   Pinterest  savepin.app/download.php
// Terabox tidak ada: api pihak ketiga upstream-nya 404 dan download
// langsung dari share page kena verify_v2 (captcha).

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const TIMEOUT_MS = 20_000

// ---------- helper umum ----------

async function request(url, opts = {}, { retry = false } = {}) {
  const attempt = async () => {
    try {
      return await fetch(url, {
        ...opts,
        headers: { 'User-Agent': UA, ...(opts.headers || {}) },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
    } catch (e) {
      if (e.name === 'TimeoutError' || e.name === 'AbortError') {
        throw new Error('Server tujuan terlalu lama merespons (timeout 20 detik), coba lagi ya.')
      }
      throw new Error(`Gagal menghubungi server tujuan: ${e.cause?.message || e.message}`)
    }
  }
  try {
    return await attempt()
  } catch (e) {
    if (!retry) throw e
    return attempt() // endpoint lambat/flaky (snapsave, tikwm): sekali lagi
  }
}

async function fetchText(url, opts, cfg) {
  const res = await request(url, opts, cfg)
  const text = await res.text()
  if (!res.ok) throw new Error(`Server tujuan membalas HTTP ${res.status}, coba lagi nanti ya.`)
  return { res, text }
}

async function fetchJson(url, opts, cfg) {
  const { text } = await fetchText(url, opts, cfg)
  try {
    return JSON.parse(text)
  } catch {
    throw new Error('Balasan server tujuan tidak bisa dibaca, coba lagi nanti ya.')
  }
}

function parseUrl(raw, label) {
  try {
    return new URL(String(raw || '').trim())
  } catch {
    throw new Error(`Link ${label} tidak valid.`)
  }
}

function hostIs(url, ...hosts) {
  const h = url.hostname.toLowerCase()
  return hosts.some((x) => h === x || h.endsWith('.' + x))
}

function result(source, { title = null, author = null, thumbnail = null, duration = null, medias }) {
  const clean = (medias || []).filter((m) => m && m.url)
  if (!clean.length) throw new Error('Tidak ada media yang bisa diunduh dari link itu.')
  return { source, title, author, thumbnail, duration, medias: clean }
}

const decodeEntities = (s) =>
  String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim()

function formatBytes(n) {
  const num = Number(n)
  if (!num || Number.isNaN(num)) return null
  const units = ['B', 'KB', 'MB', 'GB']
  let i = 0
  let v = num
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return `${v.toFixed(v >= 100 ? 0 : 2)} ${units[i]}`
}

// ---------- TikTok (tikwm) ----------

export async function tiktokDownload(rawUrl) {
  const url = parseUrl(rawUrl, 'TikTok')
  if (!hostIs(url, 'tiktok.com')) throw new Error('Link itu bukan link TikTok.')

  const json = await fetchJson(
    'https://www.tikwm.com/api/',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        Origin: 'https://www.tikwm.com',
        Referer: 'https://www.tikwm.com/',
      },
      body: new URLSearchParams({ url: url.href, count: '12', cursor: '0', web: '1', hd: '1' }),
    },
    { retry: true },
  )
  const d = json.data
  if (json.code !== 0 || !d) {
    throw new Error('Video TikTok tidak ditemukan. Pastikan linknya benar dan videonya publik.')
  }
  const abs = (u) => (u && u.startsWith('/') ? 'https://www.tikwm.com' + u : u)
  const medias = []
  if (Array.isArray(d.images) && d.images.length) {
    d.images.forEach((img, i) =>
      medias.push({ type: 'image', url: abs(img), quality: `Foto ${i + 1}` }),
    )
  } else {
    if (d.hdplay) medias.push({ type: 'video', url: abs(d.hdplay), quality: 'HD tanpa watermark' })
    if (d.play) medias.push({ type: 'video', url: abs(d.play), quality: 'Tanpa watermark' })
    if (d.wmplay) medias.push({ type: 'video', url: abs(d.wmplay), quality: 'Dengan watermark' })
  }
  if (d.music) {
    medias.push({
      type: 'audio',
      url: abs(d.music),
      quality: d.music_info?.title ? `Musik: ${d.music_info.title}` : 'Musik',
    })
  }
  return result('tiktok', {
    title: d.title || null,
    author: d.author?.nickname || d.author?.unique_id || null,
    thumbnail: abs(d.cover) || null,
    duration: d.duration || null,
    medias,
  })
}

// ---------- YouTube (Innertube, tanpa key) ----------

const YT_CLIENTS = [
  {
    name: 'ANDROID_VR',
    ua: 'com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; Quest 3) gzip',
    client: {
      clientName: 'ANDROID_VR', clientVersion: '1.60.19', deviceMake: 'Oculus',
      deviceModel: 'Quest 3', osName: 'Android', osVersion: '12L',
      androidSdkVersion: 32, hl: 'en', gl: 'US',
    },
  },
  {
    name: 'IOS',
    ua: 'com.google.ios.youtube/20.11.6 (iPhone16,2; U; CPU iOS 17_5_1 like Mac OS X)',
    client: {
      clientName: 'IOS', clientVersion: '20.11.6', deviceMake: 'Apple',
      deviceModel: 'iPhone16,2', osName: 'iPhone', osVersion: '17.5.1.21F90',
      hl: 'en', gl: 'US',
    },
  },
]

function youtubeId(rawUrl) {
  const url = parseUrl(rawUrl, 'YouTube')
  if (hostIs(url, 'youtu.be')) return url.pathname.slice(1).split('/')[0] || null
  if (!hostIs(url, 'youtube.com', 'youtube-nocookie.com')) return null
  if (url.searchParams.get('v')) return url.searchParams.get('v')
  const m = url.pathname.match(/\/(?:shorts|live|embed|v)\/([\w-]{11})/)
  return m ? m[1] : null
}

export async function youtubeDownload(rawUrl) {
  const id = youtubeId(rawUrl)
  if (!id || !/^[\w-]{11}$/.test(id)) throw new Error('Link YouTube tidak valid.')

  let lastReason = ''
  for (const c of YT_CLIENTS) {
    let json
    try {
      json = await fetchJson('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
        method: 'POST',
        headers: { 'User-Agent': c.ua, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          context: { client: c.client },
          videoId: id,
          racyCheckOk: true,
          contentCheckOk: true,
        }),
      })
    } catch {
      continue
    }
    const sd = json.streamingData
    if (json.playabilityStatus?.status !== 'OK' || !sd) {
      lastReason = json.playabilityStatus?.reason || json.playabilityStatus?.status || ''
      continue
    }
    const medias = []
    // Video+suara langsung (itag 18/22 dari client VR)
    for (const f of sd.formats || []) {
      if (f.url) medias.push({ type: 'video', url: f.url, quality: f.qualityLabel || 'MP4' })
    }
    // HLS adaptif (video+suara, perlu ffmpeg untuk dijadikan file)
    if (sd.hlsManifestUrl && !medias.length) {
      medias.push({ type: 'video', url: sd.hlsManifestUrl, quality: 'HLS adaptif (video + suara)' })
    }
    const adaptive = (sd.adaptiveFormats || []).filter((f) => f.url)
    // Audio terbaik per codec
    const audios = adaptive
      .filter((f) => f.mimeType?.startsWith('audio/'))
      .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))
    const seenCodec = new Set()
    for (const f of audios) {
      const codec = f.mimeType.includes('mp4') ? 'm4a' : 'opus'
      if (seenCodec.has(codec)) continue
      seenCodec.add(codec)
      medias.push({
        type: 'audio',
        url: f.url,
        quality: `${Math.round((f.bitrate || 0) / 1000)} kbps ${codec}`,
      })
    }
    // Video saja (tanpa suara) kualitas menengah, mp4 saja biar kompatibel
    const seenQ = new Set()
    for (const f of adaptive) {
      if (!f.mimeType?.startsWith('video/mp4')) continue
      if (!['720p', '480p', '360p'].includes(f.qualityLabel)) continue
      if (seenQ.has(f.qualityLabel)) continue
      seenQ.add(f.qualityLabel)
      medias.push({
        type: 'video',
        url: f.url,
        quality: `${f.qualityLabel} (video saja, tanpa suara)`,
      })
    }
    const v = json.videoDetails || {}
    return result('youtube', {
      title: v.title || null,
      author: v.author || null,
      thumbnail: v.thumbnail?.thumbnails?.at(-1)?.url || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      duration: v.lengthSeconds ? Number(v.lengthSeconds) : null,
      medias,
    })
  }
  if (/sign in|bot/i.test(lastReason)) {
    throw new Error('YouTube sedang meminta verifikasi bot untuk video ini, coba lagi beberapa saat lagi ya.')
  }
  throw new Error(
    lastReason
      ? `Video YouTube tidak bisa diunduh: ${lastReason}`
      : 'Video YouTube tidak bisa diunduh, coba lagi nanti ya.',
  )
}

// ---------- Instagram & Facebook (snapsave) ----------

// Respons snapsave berupa JS ter-packing eval(...); decode tanpa eval.
function decodeSnapsave(text) {
  const m = text.match(
    /decodeURIComponent\(escape\(r\)\)\}\("([^"]+)",\d+,"([^"]+)",(\d+),(\d+),\d+\)\)/,
  )
  if (!m) return null
  const [, payload, dict, offsetRaw, baseRaw] = m
  const offset = Number(offsetRaw)
  const base = Number(baseRaw)
  const charset = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ+/'
  let out = ''
  for (let i = 0; i < payload.length; i++) {
    let seg = ''
    while (i < payload.length && payload[i] !== dict[base]) seg += payload[i++]
    for (let j = 0; j < dict.length; j++) seg = seg.split(dict[j]).join(String(j))
    let value = 0
    const rev = seg.split('').reverse()
    for (let k = 0; k < rev.length; k++) {
      const idx = charset.indexOf(rev[k])
      if (idx !== -1 && idx < base) value += idx * Math.pow(base, k)
    }
    out += String.fromCharCode(value - offset)
  }
  try {
    return decodeURIComponent(escape(out))
  } catch {
    return out
  }
}

async function snapsaveDownload(rawUrl, platform) {
  const { text } = await fetchText(
    'https://snapsave.app/action.php?lang=id',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Origin: 'https://snapsave.app',
        Referer: 'https://snapsave.app/id',
      },
      body: new URLSearchParams({ url: rawUrl }),
    },
    { retry: true },
  )
  const decoded = decodeSnapsave(text)
  if (!decoded) {
    throw new Error(`Gagal mengambil media ${platform}. Pastikan linknya benar dan postingannya publik.`)
  }
  const inner = (decoded.split('innerHTML = "')[1] || decoded)
    .replace(/\\"/g, '"')
    .replace(/\\\//g, '/')
  const thumbnail = inner.match(/<img[^>]+src="(https:\/\/[^"]*rapidcdn[^"]*)"/)?.[1] || null
  const qualityCells = [...inner.matchAll(/video-quality[^>]*>([^<]+)</g)].map((x) => x[1].trim())

  const medias = []
  const seen = new Set()
  for (const a of inner.matchAll(/<a[^>]+href="(https:\/\/[^"]+)"[^>]*>([\s\S]{0,120}?)<\/a>/g)) {
    const href = decodeEntities(a[1])
    const label = a[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    if (!href.includes('rapidcdn.app') || seen.has(href)) continue
    seen.add(href)
    const isImage = /image|photo|foto|gambar/i.test(label)
    let quality = null
    if (/hd/i.test(label) && qualityCells.length) quality = qualityCells[0]
    else if (label) {
      quality = label.replace(/^download\s*/i, '').trim() || null
      if (/^(video|image|photo|foto|gambar)$/i.test(quality)) quality = null
    }
    medias.push({ type: isImage ? 'image' : 'video', url: href, quality })
  }
  if (!medias.length) {
    throw new Error(`Media ${platform} tidak ditemukan. Pastikan postingannya publik, bukan akun privat.`)
  }
  const desc = inner.match(/class="video-des"[^>]*>([\s\S]{0,300}?)</)?.[1]
  return result(platform.toLowerCase(), {
    title: desc && desc.trim() !== '...' ? decodeEntities(desc) : null,
    author: null,
    thumbnail,
    medias,
  })
}

export async function instagramDownload(rawUrl) {
  const url = parseUrl(rawUrl, 'Instagram')
  if (!hostIs(url, 'instagram.com')) throw new Error('Link itu bukan link Instagram.')
  if (!/\/(p|reel|reels|tv|stories)\//.test(url.pathname)) {
    throw new Error('Link Instagram harus link postingan/reel, bukan profil.')
  }
  const out = await snapsaveDownload(url.href, 'Instagram')
  out.title ??= 'Postingan Instagram'
  return out
}

export async function facebookDownload(rawUrl) {
  const url = parseUrl(rawUrl, 'Facebook')
  if (!hostIs(url, 'facebook.com', 'fb.watch', 'fb.com')) {
    throw new Error('Link itu bukan link Facebook.')
  }
  const out = await snapsaveDownload(url.href, 'Facebook')
  out.title ??= 'Video Facebook'
  return out
}

// ---------- MediaFire ----------

export async function mediafireDownload(rawUrl) {
  const url = parseUrl(rawUrl, 'MediaFire')
  if (!hostIs(url, 'mediafire.com')) throw new Error('Link itu bukan link MediaFire.')
  if (/\/folder\//.test(url.pathname)) {
    throw new Error('Link folder MediaFire belum didukung, kirim link file-nya ya.')
  }
  const res = await request(url.href)
  const text = await res.text()
  // Urutan atribut href/id di tombol ini tidak konsisten, terima dua-duanya.
  const btnTag = text.match(/<a[^>]*id="downloadButton"[^>]*>/)?.[0] || ''
  const href =
    btnTag.match(/href="([^"]+)"/)?.[1] ||
    text.match(/href="(https:\/\/download[^"]*mediafire\.com[^"]+)"/)?.[1]
  if (!href || res.status === 404 || res.url.includes('error.php')) {
    throw new Error('File MediaFire tidak ditemukan. Mungkin sudah dihapus atau linknya salah.')
  }
  const filename =
    decodeEntities(text.match(/dl-btn-label"[^>]*title="([^"]+)"/)?.[1] || '') ||
    decodeURIComponent(url.pathname.split('/').filter(Boolean).at(-2) || 'file')
  const size = text
    .match(/id="downloadButton"[^>]*>([\s\S]{0,160}?)<\/a>/)?.[1]
    ?.match(/\(([^)]+)\)/)?.[1]
    ?.trim()
  const thumbnail = text.match(/property="og:image" content="([^"]+)"/)?.[1] || null
  return result('mediafire', {
    title: filename,
    thumbnail,
    medias: [{ type: 'file', url: decodeEntities(href), quality: size || null }],
  })
}

// ---------- Google Drive / Docs ----------

const GDOC_TYPES = {
  document: { label: 'Google Docs', native: 'docx' },
  spreadsheets: { label: 'Google Sheets', native: 'xlsx' },
  presentation: { label: 'Google Slides', native: 'pptx' },
}

async function probeHeaders(url) {
  // Ambil header saja lalu batalkan body: jangan unduh file-nya di sini.
  const res = await request(url, { headers: { Range: 'bytes=0-0' } })
  const info = {
    status: res.status,
    type: res.headers.get('content-type') || '',
    disposition: res.headers.get('content-disposition') || '',
    range: res.headers.get('content-range') || '',
  }
  await res.body?.cancel().catch(() => {})
  return info
}

function filenameFromDisposition(cd) {
  const star = cd.match(/filename\*=UTF-8''([^;]+)/i)?.[1]
  if (star) return decodeURIComponent(star)
  return cd.match(/filename="([^"]+)"/)?.[1] || cd.match(/filename=([^;]+)/)?.[1]?.trim() || null
}

async function gdocResult(kind, id) {
  const { label, native } = GDOC_TYPES[kind]
  const base = `https://docs.google.com/${kind}/d/${id}/export?format=`
  const probe = await probeHeaders(base + 'pdf')
  if (probe.status === 401 || probe.status === 403) {
    throw new Error(`File ${label} itu tidak publik. Ubah aksesnya jadi "siapa saja yang memiliki link" dulu ya.`)
  }
  if (probe.status >= 400) throw new Error(`File ${label} tidak ditemukan.`)
  return result('gdrive', {
    title: filenameFromDisposition(probe.disposition)?.replace(/\.pdf$/i, '') || label,
    thumbnail: `https://drive.google.com/thumbnail?id=${id}&sz=w640`,
    medias: [
      { type: 'file', url: base + 'pdf', quality: 'PDF' },
      { type: 'file', url: base + native, quality: native.toUpperCase() },
    ],
  })
}

export async function gdriveDownload(rawUrl) {
  const url = parseUrl(rawUrl, 'Google Drive')
  if (!hostIs(url, 'drive.google.com', 'docs.google.com')) {
    throw new Error('Link itu bukan link Google Drive.')
  }
  if (/\/folders\//.test(url.pathname)) {
    throw new Error('Link folder Google Drive belum didukung, kirim link file-nya ya.')
  }
  const docMatch = url.pathname.match(/\/(document|spreadsheets|presentation)\/d\/([\w-]+)/)
  if (docMatch) return gdocResult(docMatch[1], docMatch[2])

  const id =
    url.pathname.match(/\/d\/([\w-]+)/)?.[1] || url.searchParams.get('id')
  if (!id) throw new Error('ID file Google Drive tidak ketemu di link itu.')

  const direct = `https://drive.usercontent.google.com/download?id=${id}&export=download&authuser=0&confirm=t`
  const probe = await probeHeaders(direct)
  if (probe.status === 200 || probe.status === 206) {
    const total = probe.range.match(/\/(\d+)$/)?.[1]
    return result('gdrive', {
      title: filenameFromDisposition(probe.disposition) || 'File Google Drive',
      thumbnail: `https://drive.google.com/thumbnail?id=${id}&sz=w640`,
      medias: [{ type: 'file', url: direct, quality: formatBytes(total) }],
    })
  }
  if (probe.status === 403) {
    throw new Error('File Google Drive itu tidak publik atau kuota unduhnya habis. Cek akses link-nya ya.')
  }
  // File native Docs/Sheets/Slides yang dibagikan lewat link Drive:
  // usercontent 404, coba export satu-satu.
  for (const kind of Object.keys(GDOC_TYPES)) {
    try {
      return await gdocResult(kind, id)
    } catch {
      // lanjut ke jenis berikutnya
    }
  }
  throw new Error('File Google Drive tidak ditemukan atau tidak publik.')
}

// ---------- SoundCloud ----------

function soundcloudHydration(html) {
  const m = html.match(/window\.__sc_hydration\s*=\s*(\[.*?\]);<\/script>/s)
  if (!m) return null
  try {
    return JSON.parse(m[1])
  } catch {
    return null
  }
}

let scClientCache = { id: null, at: 0 }
async function soundcloudClientId() {
  if (scClientCache.id && Date.now() - scClientCache.at < 10 * 60_000) return scClientCache.id
  const { text } = await fetchText('https://soundcloud.com/')
  const id = soundcloudHydration(text)?.find((x) => x.hydratable === 'apiClient')?.data?.id
  if (!id) throw new Error('Gagal menghubungi SoundCloud, coba lagi nanti ya.')
  scClientCache = { id, at: Date.now() }
  return id
}

export async function soundcloudDownload(rawUrl) {
  const url = parseUrl(rawUrl, 'SoundCloud')
  if (!hostIs(url, 'soundcloud.com')) throw new Error('Link itu bukan link SoundCloud.')

  const { res, text } = await fetchText(url.href)
  const hydration = soundcloudHydration(text)
  const track = hydration?.find((x) => x.hydratable === 'sound')?.data
  if (!track) {
    throw new Error('Track SoundCloud tidak ditemukan. Pastikan linknya link track, bukan playlist/profil.')
  }
  const clientId =
    hydration.find((x) => x.hydratable === 'apiClient')?.data?.id || (await soundcloudClientId())

  const transcodings = (track.media?.transcodings || [])
    .filter((t) => t.url)
    .sort((a, b) => {
      const rank = (t) =>
        t.format?.protocol === 'progressive' ? 0 : t.preset?.includes('160') ? 1 : 2
      return rank(a) - rank(b)
    })
  const medias = []
  for (const t of transcodings.slice(0, 2)) {
    try {
      const json = await fetchJson(`${t.url}?client_id=${clientId}`)
      if (!json.url) continue
      const isHls = t.format?.protocol === 'hls'
      medias.push({
        type: 'audio',
        url: json.url,
        quality: `${t.preset.replace('_', ' ')}${isHls ? ' (HLS)' : ''}`,
      })
    } catch {
      // transcoding ini gagal, coba berikutnya
    }
  }
  if (!medias.length) throw new Error('Track SoundCloud ini tidak bisa diunduh (mungkin dibatasi wilayah/label).')
  return result('soundcloud', {
    title: track.title || null,
    author: track.user?.username || null,
    thumbnail: track.artwork_url?.replace('-large', '-t500x500') || null,
    duration: track.duration ? Math.round(track.duration / 1000) : null,
    medias,
  })
}

export async function soundcloudSearch(query, limit = 5) {
  const q = String(query || '').trim()
  if (!q) throw new Error('Kata kunci pencarian SoundCloud kosong.')
  const clientId = await soundcloudClientId()
  const json = await fetchJson(
    `https://api-v2.soundcloud.com/search/tracks?q=${encodeURIComponent(q)}` +
      `&client_id=${clientId}&limit=${Math.min(Math.max(limit, 1), 20)}`,
  )
  return (json.collection || []).map((t) => ({
    title: t.title,
    author: t.user?.username || null,
    url: t.permalink_url,
    thumbnail: t.artwork_url?.replace('-large', '-t500x500') || null,
    duration: t.duration ? Math.round(t.duration / 1000) : null,
  }))
}

// ---------- Pinterest (savepin) ----------

export async function pinterestDownload(rawUrl) {
  let url = parseUrl(rawUrl, 'Pinterest')
  if (hostIs(url, 'pin.it')) {
    const res = await request(url.href)
    await res.body?.cancel().catch(() => {})
    url = new URL(res.url)
  }
  if (!hostIs(url, 'pinterest.com') && !/(^|\.)pinterest\.[a-z.]+$/.test(url.hostname)) {
    throw new Error('Link itu bukan link Pinterest.')
  }
  if (!/\/pin\//.test(url.pathname)) {
    throw new Error('Link Pinterest harus link pin, bukan profil/board.')
  }
  const pinUrl = `https://www.pinterest.com${url.pathname}`
  const { text } = await fetchText(
    `https://www.savepin.app/download.php?url=${encodeURIComponent(pinUrl)}&lang=en&type=redirect`,
  )
  const title = decodeEntities(text.match(/<h1[^>]*>([^<]+)/)?.[1] || '')

  const medias = []
  const seen = new Set()
  const pushMedia = (mediaUrl, quality) => {
    if (!mediaUrl || seen.has(mediaUrl)) return
    seen.add(mediaUrl)
    const isVideo = /\.mp4(\?|$)/i.test(mediaUrl)
    medias.push({ type: isVideo ? 'video' : 'image', url: mediaUrl, quality })
  }
  // Baris tabel kualitas (pin video): kualitas + link unduh di baris yang sama
  for (const row of text.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    const quality = row[1].match(/video-quality[^>]*>([^<]+)</)?.[1]?.trim()
    const href = row[1].match(/href="([^"]+)"/)?.[1]
    if (!quality || !href) continue
    pushMedia(extractSavepinTarget(href), quality)
  }
  // Semua link force-save lain (pin gambar / fallback)
  for (const a of text.matchAll(/href="(force-save\.php\?url=[^"]+)"/g)) {
    let target = extractSavepinTarget(a[1])
    if (target && /i\.pinimg\.com\/(?:\d+x|736x|564x)\//.test(target)) {
      target = target.replace(/i\.pinimg\.com\/(?:\d+x|736x|564x)\//, 'i.pinimg.com/originals/')
      pushMedia(target, 'Original')
    } else {
      pushMedia(target, null)
    }
  }
  if (!medias.length) {
    throw new Error('Media Pinterest tidak ditemukan. Pastikan pin-nya publik dan linknya benar.')
  }
  return result('pinterest', {
    title: title && title !== 'Pinterest Pin' ? title : 'Pin Pinterest',
    thumbnail: medias.find((m) => m.type === 'image')?.url || null,
    medias,
  })
}

function extractSavepinTarget(href) {
  const clean = decodeEntities(href)
  const m = clean.match(/force-save\.php\?url=(.+)$/)
  if (m) {
    try {
      return decodeURIComponent(m[1])
    } catch {
      return m[1]
    }
  }
  return /^https?:\/\//.test(clean) ? clean : null
}

// ---------- dispatcher ----------

export const DOWNLOADER_SOURCES = [
  'tiktok', 'youtube', 'instagram', 'facebook',
  'mediafire', 'gdrive', 'soundcloud', 'pinterest',
]

export async function downloadFromUrl(rawUrl) {
  const url = parseUrl(rawUrl, 'unduhan')
  if (hostIs(url, 'tiktok.com')) return tiktokDownload(url.href)
  if (hostIs(url, 'youtube.com', 'youtu.be', 'youtube-nocookie.com')) return youtubeDownload(url.href)
  if (hostIs(url, 'instagram.com')) return instagramDownload(url.href)
  if (hostIs(url, 'facebook.com', 'fb.watch', 'fb.com')) return facebookDownload(url.href)
  if (hostIs(url, 'mediafire.com')) return mediafireDownload(url.href)
  if (hostIs(url, 'drive.google.com', 'docs.google.com')) return gdriveDownload(url.href)
  if (hostIs(url, 'soundcloud.com')) return soundcloudDownload(url.href)
  if (hostIs(url, 'pin.it') || /(^|\.)pinterest\.[a-z.]+$/.test(url.hostname)) {
    return pinterestDownload(url.href)
  }
  throw new Error(
    'Link itu belum didukung. Yang bisa: TikTok, YouTube, Instagram, Facebook, ' +
      'MediaFire, Google Drive, SoundCloud, dan Pinterest.',
  )
}

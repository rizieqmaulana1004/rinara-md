// Fitur scrape tanpa API key (referensi PREM18, ditulis ulang):
// downloader, info/search, anime/manga. Yang mati/berbahaya/
// NSFW/stalk/spam tidak dipasang. Logic di lib/scrape-*.js.
import { card, err, usage, head, footer } from '../../lib/ui.js'
import { downloadFromUrl, soundcloudSearch } from '../../lib/scrape-downloader.js'
import { gempaTerbaru, gempaTerkini, gempaDirasakan, cariWikipedia, ringkasanWikipedia, cariLirik, cariPlayStore, cariHalodocArtikel, cariHalodocObat, quotesAnime, cariPinterest } from '../../lib/scrape-info.js'
import { komikuSearch, komikuInfo, otakudesuSearch, kusonimeSearch, kusonimeTerbaru, blueArchiveSearch, alightMotionInfo } from '../../lib/scrape-anime.js'

const clip = (s, n = 3500) => String(s || '').slice(0, n)
const list = (rows) => rows.map((r, i) => {
  const title = r.title || r.judul || r.name || r.nama || r.quote || r.wilayah || '-'
  const meta = [r.author || r.penulis || r.developer || r.karakter || r.anime || (r.magnitudo && `M${r.magnitudo}`), r.rating && `⭐ ${r.rating}`, r.type || r.tipe, r.status, r.year || r.tahun].filter(Boolean).join(' · ')
  const desc = clip(r.description || r.deskripsi || r.snippet || r.sinopsis || '', 220)
  const url = r.url || r.link || ''
  return `❒ *${i + 1}. ${title}*${meta ? `\n_${meta}_` : ''}${desc ? `\n${desc}` : ''}${url ? `\n${url}` : ''}`
}).join('\n\n')

async function sendMedia(m, conn, result) {
  const lines = [result.author && `▸ Oleh — *${result.author}*`, result.duration && `▸ Durasi — *${result.duration} detik*`, '', ...result.medias.slice(0, 8).map((x, i) => `❒ *${i + 1}. ${x.type}${x.quality ? ' · ' + x.quality : ''}*\n${x.url}`)].filter(Boolean)
  // Kirim media pertama langsung bila video/audio/gambar dan conn ada;
  // link tetap disertakan buat pilihan kualitas lain.
  const first = result.medias.find(x => ['video', 'image', 'audio'].includes(x.type))
  if (first && conn?.sendMessage) {
    try {
      const payload = first.type === 'video' ? { video: { url: first.url }, caption: clip(result.title, 900) }
        : first.type === 'image' ? { image: { url: first.url }, caption: clip(result.title, 900) }
        : { audio: { url: first.url }, mimetype: 'audio/mpeg' }
      await conn.sendMessage(m.chat, payload, { quoted: m.raw })
    } catch { /* link di bawah tetap jalan */ }
  }
  return m.reply(card(`⬇️ ${clip(result.title || 'Hasil download', 120)}`, lines.join('\n'), '⬇️'))
}

const DL = { tt:'tiktok', tiktok:'tiktok', yt:'youtube', ytmp3:'youtube', ytmp4:'youtube', ig:'instagram', igdl:'instagram', fb:'facebook', fbdl:'facebook', mf:'mediafire', mediafire:'mediafire', drive:'gdrive', gdrive:'gdrive', sc:'soundcloud', soundcloud:'soundcloud', pin:'pinterest', pindl:'pinterest', dl:'download', download:'download' }

let handler = async (m, { conn, command, text = '' }) => {
  const cmd = command.toLowerCase(), arg = String(text || '').trim()
  try {
    if (cmd === 'scrape' || cmd === 'downloader') return m.reply(card('Scrape & Downloader', [
      '⬇️ *Downloader*', '.tt <link> · .yt <link> · .ig <link> · .fb <link>', '.mf <link> · .drive <link> · .sc <link/cari> · .pin <link>', '.dl <link apa saja>',
      '', '🔎 *Info & Search*', '.gempa · .wiki <kata> · .lirik <lagu>', '.playstore <app> · .halodoc <kata> · .obat <nama>', '.pinterest <kata> · .quoteanime',
      '', '🎌 *Anime & Manga*', '.komiku <judul> · .otakudesu <judul>', '.kusonime <judul> · .animebaru · .bluearchive <nama>', '.am <link alight>',
    ].join('\n'), '🌐'))
    if (DL[cmd]) {
      if (!arg) return m.reply(usage('Downloader', `.${cmd} <link>`))
      if (cmd === 'sc' && !/^https?:\/\//.test(arg)) {
        const rows = await soundcloudSearch(arg, 5)
        return m.reply(card('🎵 SoundCloud', list(rows), '🎵'))
      }
      return sendMedia(m, conn, await downloadFromUrl(arg))
    }
    if (cmd === 'gempa') {
      const g = await gempaTerbaru()
      const rows = await gempaTerkini(3).catch(() => [])
      return m.reply(card('🌍 Gempa Terbaru BMKG', [JSON.stringify(g, null, 1).replace(/[{}"]/g, '').slice(0, 900), rows.length ? `\n*Terkini M5+:*\n${list(rows)}` : ''].join('\n'), '🌍'))
    }
    if (cmd === 'gempadirasakan') return m.reply(card('🌍 Gempa Dirasakan', list(await gempaDirasakan(5)), '🌍'))
    if (cmd === 'wiki' || cmd === 'wikipedia') {
      if (!arg) return m.reply(usage('Wikipedia', '.wiki Soekarno'))
      const r = await ringkasanWikipedia(arg).catch(() => null)
      if (r?.ringkasan || r?.extract) return m.reply(`${head('📖', r.judul || r.title || arg, r.deskripsi || r.description || '')}\n\n${clip(r.ringkasan || r.extract)}\n${r.url || ''}`)
      return m.reply(card('📖 Wikipedia', list(await cariWikipedia(arg, 5)), '📖'))
    }
    if (cmd === 'lirik' || cmd === 'lyrics') {
      if (!arg) return m.reply(usage('Lirik', '.lirik Hindia secukupnya'))
      const rows = await cariLirik(arg, 1)
      const r = rows[0] || {}
      return m.reply(`${head('🎤', r.title || r.judul || arg, r.artis || r.artist || r.author || '')}\n\n${clip(r.lyrics || r.lirik || JSON.stringify(r).slice(0, 3000))}`)
    }
    if (cmd === 'playstore') { if (!arg) return m.reply(usage('Play Store', '.playstore whatsapp')); return m.reply(card('▶️ Play Store', list(await cariPlayStore(arg, 5)), '▶️')) }
    if (cmd === 'halodoc') { if (!arg) return m.reply(usage('Halodoc', '.halodoc demam')); return m.reply(card('🩺 Halodoc', list(await cariHalodocArtikel(arg, 5)), '🩺')) }
    if (cmd === 'obat') { if (!arg) return m.reply(usage('Obat', '.obat paracetamol')); return m.reply(card('💊 Obat & Vitamin', list(await cariHalodocObat(arg, 5)), '💊')) }
    if (cmd === 'pinterest' || cmd === 'pinsearch') {
      if (!arg) return m.reply(usage('Pinterest', '.pinterest anime girl'))
      const rows = await cariPinterest(arg, 5)
      const img = rows[0]?.image || rows[0]?.gambar || rows[0]?.url
      if (img && conn?.sendMessage) { try { await conn.sendMessage(m.chat, { image: { url: img }, caption: clip(rows[0].title || arg, 500) }, { quoted: m.raw }) } catch {} }
      return m.reply(card('📌 Pinterest', list(rows), '📌'))
    }
    if (cmd === 'quoteanime') { const rows = await quotesAnime(); return m.reply(card('🎌 Quote Anime', list(Array.isArray(rows) ? rows.slice(0, 5) : [rows]), '🎌')) }
    if (cmd === 'komiku') { if (!arg) return m.reply(usage('Komiku', '.komiku one piece')); return m.reply(card('📚 Komiku', list(await komikuSearch(arg, { limit: 5 })), '📚')) }
    if (cmd === 'otakudesu') { if (!arg) return m.reply(usage('Otakudesu', '.otakudesu naruto')); return m.reply(card('🎌 Otakudesu', list(await otakudesuSearch(arg, { limit: 5 })), '🎌')) }
    if (cmd === 'kusonime') { if (!arg) return m.reply(usage('Kusonime', '.kusonime naruto')); return m.reply(card('🎌 Kusonime', list(await kusonimeSearch(arg, { limit: 5 })), '🎌')) }
    if (cmd === 'animebaru') return m.reply(card('🎌 Anime Terbaru', list(await kusonimeTerbaru({ limit: 5 })), '🎌'))
    if (cmd === 'bluearchive') { if (!arg) return m.reply(usage('Blue Archive', '.bluearchive hina')); return m.reply(card('💙 Blue Archive', list(await blueArchiveSearch(arg, { limit: 5 })), '💙')) }
    if (cmd === 'am' || cmd === 'alight') { if (!arg) return m.reply(usage('Alight Motion', '.am <link>')); const r = await alightMotionInfo(arg); return m.reply(card('🎬 Alight Motion', clip(JSON.stringify(r, null, 1).replace(/[{}"]/g, ''), 1500), '🎬')) }
  } catch (e) {
    return m.reply(err('Scrape', e.message || 'Gagal, coba lagi nanti.'))
  }
}
handler.help = ['scrape','tt','yt','ig','fb','dl','gempa','wiki','lirik','komiku']
handler.tags = ['scrape']
handler.command = /^(scrape|downloader|dl|download|tt|tiktok|yt|ytmp3|ytmp4|ig|igdl|fb|fbdl|mf|mediafire|drive|gdrive|sc|soundcloud|pin|pindl|gempa|gempadirasakan|wiki|wikipedia|lirik|lyrics|playstore|halodoc|obat|pinterest|pinsearch|quoteanime|komiku|otakudesu|kusonime|animebaru|bluearchive|am|alight)$/i
export default handler

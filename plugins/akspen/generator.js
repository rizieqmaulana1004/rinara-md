// Plugin generator AI premium Rinara-MD: .generator (menu) +
// .genjudul .gencover .genbab .genlanjut .gentokoh .genhook
// .genending .genworld. Gate premium di pintu: free dapat
// upsell (tanpa harga, harga/pembayaran di luar bot), premium
// dan owner lolos. Teks lewat /bot/analyze kind gen-*, cover
// lewat /bot/cover (gambar URL atau base64, dua-duanya dikirim
// sebagai gambar WA). Command ini exempt limit harian
// (lib/limit.js): upsell free tidak membakar limit, premium
// memang tanpa limit.
import { GENERATORS, GENERATOR_COMMANDS, GENERATOR_MAX_CHARS, generateCover } from '../../lib/generator.js'
import { analyze } from '../../lib/analisis.js'
import { isPremium } from '../../lib/premium.js'
import { err, usage, head, footer, loading, panel, cmd, card } from '../../lib/ui.js'

export function formatGeneratorMenu() {
  return panel('⭐', 'Premium AI', [
    cmd('.generator', 'Menu generator AI khusus premium'),
    ...Object.entries(GENERATORS).map(([name, s]) => cmd(`.${name} <teks>`, s.desc)),
    '│    _Khusus premium · owner selalu bisa._',
    '│    _Bisa reply teksnya, lalu ketik command._',
  ])
}

export function upsellMessage() {
  return card('Premium AI', [
    'Generator AI ini khusus member *premium* ya:',
    '',
    ...Object.entries(GENERATORS).map(([name, s]) => `▸ \`.${name}\` — ${s.desc}`),
    '',
    '⭐ Premium juga: tanpa limit harian, analisis maks 24.000 karakter.',
    'Mau aktifkan? Hubungi admin AKSPEN ya.',
    'Cek statusmu: `.premium`',
  ].join('\n'), '⭐')
}

function errorMessage(label, e) {
  if (e.code === 'ai_not_configured' || e.code === 'bot_not_configured')
    return err(label, 'Generator AI belum dikonfigurasi admin.\nCoba lagi nanti ya.')
  if (e.code === 'unauthorized')
    return err(label, 'Token bot ditolak server AKSPEN.\nAdmin: cek env AKSPEN_BOT_TOKEN di bot, samakan dengan server, restart bot.')
  if (e.code === 'rate_limited')
    return err(label, 'Lagi ramai, tunggu sebentar lalu coba lagi ya.')
  if (e.code === 'ai_image_unavailable')
    return err(label, 'Provider gambar lagi tidak bisa generate cover.' +
      (e.prompt
        ? `\n\nPrompt cover siap pakai (tempel ke generator gambar lain):\n\`\`\`\n${e.prompt}\n\`\`\``
        : '\nCoba lagi sebentar ya.'))
  if (e.code === 'ai_upstream_error' || e.code === 'cover_invalid')
    return err(label, 'Provider AI web lagi bermasalah.\nCoba lagi sebentar ya.')
  if (e.name === 'TimeoutError' || e.name === 'AbortError')
    return err(label, 'Generatornya kelamaan, provider AI tidak menjawab.\nCoba lagi sebentar ya.')
  if (/too_long|too_large|invalid_text|text_too/.test(e.code || ''))
    return err(label, 'Bahannya kepanjangan buat generator ini.\nPendekkan sedikit, lalu coba lagi ya.')
  return err(label, 'Generatornya gagal jalan.\nCoba lagi sebentar ya.')
}

// Caption WA maks ~1024 karakter: caption server dipotong aman.
export function coverCaption(serverCaption = '') {
  const extra = String(serverCaption || '').trim()
  const lines = ['🎨 *Generator Cover AKSPEN*']
  if (extra) lines.push(extra.length > 800 ? extra.slice(0, 800).replace(/\s+\S*$/, '') + '…' : extra)
  else lines.push('Covermu jadi. Kurang cocok? Coba `.gencover` lagi dengan tema lebih spesifik.')
  lines.push('_⭐ Premium AI · hasil AI, cek lagi sebelum dipakai._')
  return lines.join('\n').slice(0, 1024)
}

async function sendCover(m, conn, result) {
  const caption = coverCaption(result.caption)
  if (result.url && typeof m.replyImage === 'function') {
    try { return await m.replyImage(result.url, caption) }
    catch { /* jatuh ke jalur conn/link di bawah */ }
  }
  if (conn?.sendMessage) {
    const image = result.url ? { url: result.url } : result.buffer
    return conn.sendMessage(m.chat,
      { image, caption, ...(result.mimetype ? { mimetype: result.mimetype } : {}) },
      { quoted: m.raw })
  }
  if (result.url) return m.reply(`${caption}\n${result.url}`)
  throw Object.assign(new Error('cover_invalid'), { code: 'cover_invalid' })
}

export function createGeneratorHandler({
  premiumFn = isPremium, analyzeFn = analyze, coverFn = generateCover,
} = {}) {
  const busy = new Set()
  const handler = async (m, { conn, command, text, isOwner } = {}) => {
    const name = String(command || '').toLowerCase()
    // Gate dulu sebelum apa pun: free = upsell, owner lolos
    // walau nomornya tidak ada di daftar premium (isPremium
    // sendiri juga meloloskan owner dari config).
    if (!isOwner && !premiumFn(m.sender)) return m.reply(upsellMessage())
    if (name === 'generator' || !GENERATORS[name]) return m.reply(formatGeneratorMenu())
    const spec = GENERATORS[name]
    const t = (text || m.quoted?.text || '').trim()
    if (!t) return m.reply(usage(spec.label + ' AKSPEN', spec.example,
      `Atau reply teksnya, lalu ketik \`.${name}\`.\nMinimal ${spec.min} karakter · maksimal ${GENERATOR_MAX_CHARS.toLocaleString('id-ID')} karakter.`))
    if (t.length < spec.min) return m.reply(err(spec.label,
      `Bahannya kependekan: ${t.length} karakter.\nMinimal ${spec.min} karakter ya.`))
    if (t.length > GENERATOR_MAX_CHARS) return m.reply(err(spec.label,
      `Bahannya kepanjangan: ${t.length.toLocaleString('id-ID')} karakter.\nMaksimal ${GENERATOR_MAX_CHARS.toLocaleString('id-ID')} karakter. Potong per bab/adegan ya.`))
    const who = m.sender || m.chat
    if (busy.has(who)) return m.reply(err(spec.label,
      'Generator sebelumnya masih jalan.\nTunggu hasilnya dulu ya.'))
    busy.add(who)
    try {
      await m.reply(loading(spec.label, spec.cover
        ? '⏳ Lagi dibuat covernya, tunggu sebentar...'
        : '⏳ Lagi dibuat AI AKSPEN, tunggu sebentar...'))
      if (spec.cover) return await sendCover(m, conn, await coverFn(t))
      const out = await analyzeFn(spec.kind, t)
      return m.reply(`${head('⭐', spec.label + ' AKSPEN', 'Premium AI · hasil AI, sunting lagi sebelum terbit')}\n\n${out}${footer('Kurang cocok? Coba lagi dengan bahan lebih spesifik, atau `.generator` buat generator lain.')}`)
    } catch (e) {
      console.error(`[rinara] generator ${name} gagal: code=${e.code || '-'} status=${e.status || '-'} ${e.message || ''}`)
      return m.reply(errorMessage(spec.label, e))
    } finally { busy.delete(who) }
  }
  handler.help = GENERATOR_COMMANDS.map(c => c === 'generator' ? c : `${c} <teks>`)
  handler.tags = ['akspen']
  handler.command = new RegExp(`^(${GENERATOR_COMMANDS.join('|')})$`, 'i')
  return handler
}

export default createGeneratorHandler()

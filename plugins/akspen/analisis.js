import { analyze, KINDS, MIN_CHARS, MAX_CHARS } from '../../lib/analisis.js'
import { isPremium } from '../../lib/premium.js'
import { err, usage, head, footer, loading } from '../../lib/ui.js'

export const PREMIUM_MAX_CHARS = 24000

const busy = new Set()
const lastAt = new Map()

let handler = async (m, { command, text }) => {
  const kind = command.toLowerCase()
  const label = KINDS[kind].label
  const t = (text || m.quoted?.text || '').trim()
  if (!t) return m.reply(usage(label+' AKSPEN',`.${kind} <teks>`,`Atau reply teks/bab, lalu ketik \`.${kind}\`.\nMinimal ${MIN_CHARS} karakter · maksimal ${MAX_CHARS.toLocaleString('id-ID')} karakter.`))
  if (t.length < MIN_CHARS) return m.reply(err(label,`Teksnya kependekan: ${t.length} karakter.\nMinimal ${MIN_CHARS} karakter ya.`))
  const premium = isPremium(m.sender)
  const maxChars = premium ? PREMIUM_MAX_CHARS : MAX_CHARS
  if (t.length > maxChars) return m.reply(err(label,`Teksnya kepanjangan: ${t.length.toLocaleString('id-ID')} karakter.\nMaksimal ${maxChars.toLocaleString('id-ID')} karakter${premium?' (premium)':''}. Potong per bab/adegan ya.`))
  const who = m.sender || m.chat
  const cooldown = premium ? 3000 : 10000
  if (busy.has(who)) return m.reply(err(label,'Analisis sebelumnya masih jalan.\nTunggu hasilnya dulu ya.'))
  if (Date.now() - (lastAt.get(who) || 0) < cooldown) return m.reply(err(label,`Jeda dulu ${cooldown/1000} detik antar analisis ya.`))
  busy.add(who); lastAt.set(who, Date.now())
  try {
    await m.reply(loading(label, '⏳ Lagi dianalisis AI AKSPEN, tunggu sebentar...'))
    const out = await analyze(kind, t)
    return m.reply(`${head('✍️',label+' AKSPEN','Rubrik 5 aspek · bukti kutipan · saran revisi')}\n\n${out}${footer('Analisis AI, bukan penilaian admin AKSPEN')}`)
  } catch (e) {
    console.error(`[rinara] analisis ${kind} gagal: code=${e.code || '-'} status=${e.status || '-'} ${e.message || ''}`)
    if (e.code === 'ai_not_configured' || e.code === 'bot_not_configured') return m.reply(err(label,'Analisis AI belum dikonfigurasi admin.\nCoba lagi nanti ya.'))
    if (e.code === 'unauthorized') return m.reply(err(label,'Token bot ditolak server AKSPEN.\nAdmin: cek env AKSPEN_BOT_TOKEN di bot, samakan dengan server, restart bot.'))
    if (e.code === 'ai_upstream_error') return m.reply(err(label,'Provider AI web lagi bermasalah.\nCoba lagi sebentar ya.'))
    if (e.name === 'TimeoutError' || e.name === 'AbortError') return m.reply(err(label,'Analisisnya kelamaan, provider AI tidak menjawab.\nCoba lagi sebentar ya.'))
    return m.reply(err(label,'Analisisnya gagal jalan.\nCoba lagi sebentar ya.'))
  } finally { busy.delete(who) }
}
handler.help = ['analisis <teks>', 'dialog <teks>', 'narasi <teks>']
handler.tags = ['akspen']
handler.command = /^(analisis|dialog|narasi)$/i
export default handler

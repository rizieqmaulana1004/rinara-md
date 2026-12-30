import { analyze, KINDS, MIN_CHARS, MAX_CHARS } from '../../lib/analisis.js'
import { isPremium } from '../../lib/premium.js'

export const PREMIUM_MAX_CHARS = 24000

const busy = new Set()
const lastAt = new Map()

let handler = async (m, { command, text }) => {
  const kind = command.toLowerCase()
  const label = KINDS[kind].label
  const t = (text || m.quoted?.text || '').trim()
  if (!t) return m.reply(`*${label} AKSPEN*\n\nKirim: *.${kind} <teks>*\natau reply teks/bab dengan *.${kind}*\nMinimal ${MIN_CHARS} karakter, maksimal ${MAX_CHARS.toLocaleString('id-ID')}.`)
  if (t.length < MIN_CHARS) return m.reply(`Teksnya kependekan (${t.length} karakter), minimal ${MIN_CHARS}.`)
  const premium = isPremium(m.sender)
  const maxChars = premium ? PREMIUM_MAX_CHARS : MAX_CHARS
  if (t.length > maxChars) return m.reply(`Teksnya kepanjangan (${t.length.toLocaleString('id-ID')} karakter), maksimal ${maxChars.toLocaleString('id-ID')}${premium ? ' (premium)' : ''}. Potong per bab/adegan ya.`)
  const who = m.sender || m.chat
  const cooldown = premium ? 3000 : 10000
  if (busy.has(who)) return m.reply('Analisis sebelumnya masih jalan, tunggu hasilnya dulu ya.')
  if (Date.now() - (lastAt.get(who) || 0) < cooldown) return m.reply(`Jeda dulu ${cooldown / 1000} detik antar analisis ya.`)
  busy.add(who); lastAt.set(who, Date.now())
  try {
    await m.reply(`⏳ ${label} lagi jalan, tunggu sebentar...`)
    const out = await analyze(kind, t)
    return m.reply(`*${label} AKSPEN* 📚\n\n${out}\n\n_Analisis AI, bukan penilaian admin._`)
  } catch (e) {
    if (e.code === 'ai_not_configured') return m.reply('Analisis AI belum dikonfigurasi. Isi env AKSPEN_AI_BASE_URL, AKSPEN_AI_MODEL, AKSPEN_AI_API_KEY di panel/PC bot, lalu restart.')
    return m.reply(`Analisis gagal (${e.message}). Coba lagi sebentar, atau cek provider AI-nya nyala.`)
  } finally { busy.delete(who) }
}
handler.help = ['analisis <teks>', 'dialog <teks>', 'narasi <teks>']
handler.tags = ['akspen']
handler.command = /^(analisis|dialog|narasi)$/i
export default handler

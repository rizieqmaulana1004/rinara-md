import { usageOf, FREE_DAILY_LIMIT, FREE_DAILY_ANALYSIS } from '../../lib/limit.js'
import { isPremium, isOwner, premiumUntil, fmtDate } from '../../lib/premium.js'
import { card, row } from '../../lib/ui.js'

let handler = async (m) => {
  if (isOwner(m.sender)) return m.reply(card('Limit Rinara-MD','👑 Owner · tanpa limit.'))
  if (isPremium(m.sender)) {
    return m.reply(card('Limit Rinara-MD',`⭐ Premium aktif sampai *${fmtDate(premiumUntil(m.sender))}*.\nTanpa limit harian · analisis maks 24.000 karakter.`))
  }
  const u = usageOf(m.sender)
  return m.reply(card('Limit Harian',[row('Command',`${u.total} / ${FREE_DAILY_LIMIT} terpakai`),row('Analisis',`${u.analysis} / ${FREE_DAILY_ANALYSIS} terpakai`),row('Sisa command',Math.max(0,FREE_DAILY_LIMIT-u.total)),'','⭐ Premium tanpa limit, hubungi admin AKSPEN.','Reset tengah malam WIB.'].join('\n')))
}
handler.help = ['limit']
handler.tags = ['akspen']
handler.command = /^limit$/i
export default handler

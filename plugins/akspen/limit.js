import { usageOf, FREE_DAILY_LIMIT, FREE_DAILY_ANALYSIS } from '../../lib/limit.js'
import { isPremium, isOwner, premiumUntil, fmtDate } from '../../lib/premium.js'

let handler = async (m) => {
  if (isOwner(m.sender)) return m.reply('👑 Owner: tanpa limit.')
  if (isPremium(m.sender)) {
    return m.reply(`⭐ Premium aktif sampai *${fmtDate(premiumUntil(m.sender))}*: tanpa limit harian, analisis maks 24.000 karakter.`)
  }
  const u = usageOf(m.sender)
  return m.reply(`*Limit Harian Rinara-MD*\n\nCommand terpakai: ${u.total}/${FREE_DAILY_LIMIT}\nAnalisis terpakai: ${u.analysis}/${FREE_DAILY_ANALYSIS}\nSisa command: ${Math.max(0, FREE_DAILY_LIMIT - u.total)}\n\n⭐ Premium tanpa limit — hubungi admin AKSPEN. Reset tengah malam WIB.`)
}
handler.help = ['limit']
handler.tags = ['akspen']
handler.command = /^limit$/i
export default handler

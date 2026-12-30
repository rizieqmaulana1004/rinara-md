import { card, err, ok, usage } from '../../lib/ui.js'
// Premium Rinara-MD: .premium cek status sendiri; owner kelola
// .addprem <nomor> <hari> / .delprem <nomor> / .listprem
import { isPremium, premiumUntil, addPremium, delPremium, listPremium, fmtDate, isOwner } from '../../lib/premium.js'

let handler = async (m, { command, text }) => {
  const cmd = command.toLowerCase()
  if (cmd === 'premium') {
    if (isOwner(m.sender)) return m.reply(card('Premium Rinara-MD','👑 Kamu owner, premium selamanya.'))
    const until = premiumUntil(m.sender)
    return m.reply(until > Date.now()
      ? card('Premium Rinara-MD',`⭐ Aktif sampai *${fmtDate(until)}*.\nTanpa limit · analisis maks 24.000 karakter · jeda 3 detik · Generator AI (.generator).`)
      : card('Premium Rinara-MD','Kamu belum premium.\nMinta admin AKSPEN mengaktifkan ya.\n\n⭐ Premium: tanpa limit, analisis 24.000 karakter, jeda 3 detik, Generator AI (.generator).\nFree: 20 command/hari, analisis 3/hari.'))
  }
  if (!isOwner(m.sender)) return m.reply(err('Premium','Khusus owner bot.'))
  if (cmd === 'listprem') {
    const rows = listPremium()
    if (!rows.length) return m.reply(card('User Premium','Belum ada user premium.'))
    return m.reply(card('User Premium', rows.map(([num,until],i)=>`*${i+1}.* ${num}\n   sampai ${fmtDate(until)}`).join('\n')))
  }
  const [numRaw, daysRaw] = (text || '').trim().split(/\s+/)
  const target = m.mentionedJid?.[0]?.split('@')[0] || numRaw
  if (!target || !/^\d{10,15}$/.test(target.replace(/\D/g, ''))) {
    return m.reply(cmd === 'addprem'
      ? usage('Tambah Premium','.addprem 628xxxxxxxxxx 30')
      : usage('Cabut Premium','.delprem 628xxxxxxxxxx'))
  }
  if (cmd === 'delprem') {
    delPremium(target)
    return m.reply(ok('Premium Dicabut',target.replace(/\D/g,'')))
  }
  const days = parseInt(daysRaw, 10)
  if (!days || days < 1 || days > 3650) return m.reply(usage('Tambah Premium','.addprem 628xxxxxxxxxx 30','Hari harus 1–3650.'))
  const until = addPremium(target, days)
  return m.reply(ok('Premium Aktif',`${target.replace(/\D/g,'')} · +${days} hari\nSampai *${fmtDate(until)}*.`))
}
handler.help = ['premium', 'addprem <nomor> <hari>', 'delprem <nomor>', 'listprem']
handler.tags = ['owner']
handler.command = /^(premium|addprem|delprem|listprem)$/i
export default handler

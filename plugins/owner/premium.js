// Premium Rinara-MD: .premium cek status sendiri; owner kelola
// .addprem <nomor> <hari> / .delprem <nomor> / .listprem
import { isPremium, premiumUntil, addPremium, delPremium, listPremium, fmtDate, isOwner } from '../../lib/premium.js'

let handler = async (m, { command, text }) => {
  const cmd = command.toLowerCase()
  if (cmd === 'premium') {
    if (isOwner(m.sender)) return m.reply('👑 Kamu owner, premium selamanya.')
    const until = premiumUntil(m.sender)
    return m.reply(until > Date.now()
      ? `⭐ Premium aktif sampai *${fmtDate(until)}*.\nKeuntungan: analisis maks 24.000 karakter, jeda 3 detik.`
      : 'Kamu belum premium. Minta admin AKSPEN mengaktifkan ya.\nPremium: analisis maks 24.000 karakter, jeda 3 detik (biasa 12.000, jeda 10 detik).')
  }
  if (!isOwner(m.sender)) return m.reply('Khusus owner bot.')
  if (cmd === 'listprem') {
    const rows = listPremium()
    if (!rows.length) return m.reply('Belum ada user premium.')
    return m.reply('*User Premium Rinara-MD* ⭐\n\n' +
      rows.map(([num, until], i) => `${i + 1}. ${num} — sampai ${fmtDate(until)}`).join('\n'))
  }
  const [numRaw, daysRaw] = (text || '').trim().split(/\s+/)
  const target = m.mentionedJid?.[0]?.split('@')[0] || numRaw
  if (!target || !/^\d{10,15}$/.test(target.replace(/\D/g, ''))) {
    return m.reply(cmd === 'addprem'
      ? 'Pakai: *.addprem 628xxxxxxxxxx 30* (nomor + hari)'
      : 'Pakai: *.delprem 628xxxxxxxxxx*')
  }
  if (cmd === 'delprem') {
    delPremium(target)
    return m.reply(`Premium ${target.replace(/\D/g, '')} dicabut.`)
  }
  const days = parseInt(daysRaw, 10)
  if (!days || days < 1 || days > 3650) return m.reply('Hari harus 1-3650. Contoh: *.addprem 628xxxxxxxxxx 30*')
  const until = addPremium(target, days)
  return m.reply(`⭐ Premium ${target.replace(/\D/g, '')} aktif +${days} hari, sampai *${fmtDate(until)}*.`)
}
handler.help = ['premium', 'addprem <nomor> <hari>', 'delprem <nomor>', 'listprem']
handler.tags = ['owner']
handler.command = /^(premium|addprem|delprem|listprem)$/i
export default handler

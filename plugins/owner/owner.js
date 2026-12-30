import { card, ok } from '../../lib/ui.js'
// Command owner: ping, mode self/public, restart. Sengaja TIDAK ada
// exec/getsession/saveplugin/backup warisan — permukaan bahaya dibuang.
let handler = async (m, { command, state }) => {
  const cmd = command.toLowerCase()
  if (cmd === 'ping') return m.reply(card('Rinara-MD','🏓 Pong! Bot nyala & siap.'))
  if (cmd === 'self') { state.selfMode = true; return m.reply(ok('Mode Self','Cuma owner yang direspon.')) }
  if (cmd === 'public') { state.selfMode = false; return m.reply(ok('Mode Public','Semua orang bisa pakai command AKSPEN.')) }
  if (cmd === 'restart') {
    await m.reply(card('Rinara-MD','⏳ Restart bot...'))
    setTimeout(() => process.exit(0), 500) // index.js launcher menyalakan lagi
  }
}
handler.help = ['ping', 'self', 'public', 'restart']
handler.tags = ['owner']
handler.command = /^(ping|self|public|restart)$/i
handler.owner = true
export default handler

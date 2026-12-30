// Command owner: ping, mode self/public, restart. Sengaja TIDAK ada
// exec/getsession/saveplugin/backup warisan — permukaan bahaya dibuang.
let handler = async (m, { command, state }) => {
  const cmd = command.toLowerCase()
  if (cmd === 'ping') return m.reply('🏓 Pong! Rinara-MD nyala.')
  if (cmd === 'self') { state.selfMode = true; return m.reply('Mode *self* nyala: cuma owner yang direspon.') }
  if (cmd === 'public') { state.selfMode = false; return m.reply('Mode *public* nyala: semua orang bisa pakai command AKSPEN.') }
  if (cmd === 'restart') {
    await m.reply('Restart bot...')
    setTimeout(() => process.exit(0), 500) // index.js launcher menyalakan lagi
  }
}
handler.help = ['ping', 'self', 'public', 'restart']
handler.tags = ['owner']
handler.command = /^(ping|self|public|restart)$/i
handler.owner = true
export default handler

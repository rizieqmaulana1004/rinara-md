import { searchEntries, formatEntries, TOOL_TYPES } from '../../lib/akspen.js'
import { card, usage, row } from '../../lib/ui.js'

let handler = async (m, { command, text }) => {
  const cmd = command.toLowerCase()
  if (cmd === 'hitung') {
    const t = (text || m.quoted?.text || '').trim()
    if (!t) return m.reply(usage('Hitung Kata','.hitung <teks>','Atau reply teksnya, lalu ketik `.hitung`.'))
    const words = t.split(/\s+/).filter(Boolean)
    const freq = {}
    for (const w of words) {
      const k = w.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, '')
      if (k) freq[k] = (freq[k] || 0) + 1
    }
    const repeated = Object.entries(freq).filter(([, n]) => n > 2).sort((a, b) => b[1] - a[1]).slice(0, 5)
    return m.reply(card('Hitung Kata', [row('Kata',words.length),row('Karakter',t.length),row('Kalimat',(t.match(/[.!?]+/g)||[]).length||1),...(repeated.length?['',`*Kata berulang*`,repeated.map(([w,n])=>`├ ${w} — ${n}x`).join('\n')]:[])].join('\n')))
  }
  const q = (text || '').trim()
  if (!q) return m.reply(usage(cmd[0].toUpperCase()+cmd.slice(1)+' AKSPEN',`.${cmd} rindu`))
  const results = await searchEntries(TOOL_TYPES[cmd], q)
  return m.reply(formatEntries(cmd[0].toUpperCase() + cmd.slice(1), q, results))
}
handler.help = ['kamus <kata>', 'idiom <ungkapan>', 'istilah <kata>', 'kolokasi <kata>', 'aksara <kata>', 'daerah <kata>', 'ipa <kata>', 'konjugasi <kata>', 'hitung <teks>']
handler.tags = ['akspen']
handler.command = /^(kamus|kosakata|idiom|peribahasa|istilah|kolokasi|aksara|daerah|ipa|fonetik|konjugasi|hitung)$/i
export default handler

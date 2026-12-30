import { searchEntries, formatEntries, TOOL_TYPES } from '../../lib/akspen.js'
import { fetchRegistry, formatRegistry, findTool } from '../../lib/registry.js'
import { analyze } from '../../lib/analisis.js'
import { card, usage, row, bullet, link } from '../../lib/ui.js'

let handler = async (m, { command, text }) => {
  const cmd = command.toLowerCase()
  if (cmd === 'tools') return m.reply(formatRegistry(await fetchRegistry()))
  if (cmd === 'tool') {
    const [slug, ...rest] = (text || '').trim().split(/\s+/)
    const input = rest.join(' ') || m.quoted?.text || ''
    const tool = findTool(await fetchRegistry(), slug)
    if (!tool) return m.reply(usage('Tools AKSPEN', '.tools', 'Lihat daftar tools terbaru, lalu `.tool <slug> <input>`.'))
    if (tool.kind === 'entries') {
      if (!input) return m.reply(usage(tool.name, `.tool ${tool.slug} rindu`))
      return m.reply(formatEntries(tool.name, input, await searchEntries(tool.extra, input)))
    }
    if (tool.kind === 'analisis') {
      if (input.length < 50) return m.reply(usage(tool.name, `.tool ${tool.slug} <teks>`, 'Minimal 50 karakter, atau reply teksnya.'))
      await m.reply(card(tool.name, '⏳ Lagi dianalisis, tunggu sebentar...'))
      return m.reply(await analyze(tool.extra, input))
    }
    if (tool.kind === 'hitung') return handler(m, { command: 'hitung', text: input })
    return m.reply(card(tool.name, `${tool.desc}

${link('Buka di web AKSPEN', tool.url)}`))
  }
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
    return m.reply(card('Hitung Kata', [row('Kata',words.length),row('Karakter',t.length),row('Kalimat',(t.match(/[.!?]+/g)||[]).length||1),...(repeated.length?['',`*Kata berulang*`,repeated.map(([w,n])=>bullet(`${w} — ${n}x`)).join('\n')]:[])].join('\n')))
  }
  const q = (text || '').trim()
  if (!q) return m.reply(usage(cmd[0].toUpperCase()+cmd.slice(1)+' AKSPEN',`.${cmd} rindu`))
  const results = await searchEntries(TOOL_TYPES[cmd], q)
  return m.reply(formatEntries(cmd[0].toUpperCase() + cmd.slice(1), q, results))
}
handler.help = ['tools', 'tool <slug> <input>', 'kamus <kata>', 'idiom <ungkapan>', 'istilah <kata>', 'kolokasi <kata>', 'aksara <kata>', 'daerah <kata>', 'ipa <kata>', 'konjugasi <kata>', 'hitung <teks>']
handler.tags = ['akspen']
handler.command = /^(tools|tool|kamus|kosakata|idiom|peribahasa|istilah|kolokasi|aksara|daerah|ipa|fonetik|konjugasi|hitung)$/i
export default handler

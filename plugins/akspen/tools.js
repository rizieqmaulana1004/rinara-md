// Tools AKSPEN versi WA penuh (48/48 slug registry jalan di WA):
// .tools menu rapi per kategori + contoh input + badge mode,
// .tool <slug> <input> dispatch ke lib/webtools.js (32 slug web:
// lokal/AI/entries/sesi), entries kamus, analisis, hitung kata.
// Tools baru di web yang belum ada versi WA-nya tampil 🌐 + link.
import { searchEntries, formatEntries, TOOL_TYPES } from '../../lib/akspen.js'
import { fetchRegistry, findTool, registryIsFallback } from '../../lib/registry.js'
import { analyze } from '../../lib/analisis.js'
import {
  WEB_TOOLS, MODE_BADGE, webTools, formatDifferentiatedEntries, DIFFERENTIATED_SLUGS,
} from '../../lib/webtools.js'
import { card, panel, cmdLine, usage, row, bullet, link, head, footer, err, loading } from '../../lib/ui.js'

// Contoh input buat slug non-webtools (entries/analisis/hitung).
const EXAMPLES = {
  kbbi: 'rindu', tesaurus: 'besar', 'kamus-bahasa': 'love', 'kosakata-sastra': 'senja',
  'kamus-istilah': 'pov', 'hitung-kata': '<teks>', 'analisis-bab': '<teks bab>',
  'analisis-dialog': '<teks dialog>', 'analisis-narasi': '<teks narasi>',
  'idiom-peribahasa-majas': 'besar kepala', 'fonetik-ipa': 'cinta', konjugasi: 'makan',
  'etimologi-keluarga-kata': 'sekolah', 'contoh-kalimat': 'rindu',
  'kolokasi-frekuensi': 'cinta', 'alfabet-aksara-transliterasi': 'aksara',
}
const modeOf = (tool) => WEB_TOOLS[tool.slug]?.mode ||
  (tool.kind === 'entries' ? 'entries'
    : tool.kind === 'analisis' || (tool.kind === 'ai' && ['analisis', 'dialog', 'narasi'].includes(tool.extra)) ? 'analisis'
    : tool.kind === 'ai' ? 'ai'
    : tool.kind === 'session' ? 'sesi'
    : tool.kind === 'hitung' || tool.kind === 'local' ? 'hitung' : 'web')
const exampleOf = (tool) => {
  const ex = WEB_TOOLS[tool.slug]?.example ?? EXAMPLES[tool.slug] ?? '<input>'
  return ex.length > 42 ? ex.slice(0, 41) + '…' : ex
}
const CAT_ICON = {
  'Bahasa Indonesia': '🇮🇩', 'Bahasa Asing': '🌍', Kepenulisan: '✍️',
  Sastra: '📖', Belajar: '📚',
}

// Menu .tools: hero + panel per kategori, satu baris per tool
// berisi contoh persis yang diketik + badge mode. Filter opsional:
// .tools <kategori> atau .tools ai|lokal|kamus|sesi
export function formatToolsMenu(tools, { fallback = false, filter = '' } = {}) {
  const f = String(filter || '').trim().toLowerCase()
  const rows = !f ? tools : tools.filter(t =>
    t.category.toLowerCase().includes(f) || modeOf(t) === f ||
    MODE_BADGE[modeOf(t)].toLowerCase().includes(f) || t.slug.includes(f))
  const byCat = {}
  for (const t of rows) (byCat[t.category] ||= []).push(t)
  const parts = [card('Tools AKSPEN', [
    `${rows.length} tools jalan langsung di WhatsApp, sama kayak web.`,
    'Pakai persis contohnya, ganti isinya:',
    '`.tool <slug> <input>`',
    '',
    '⚡ lokal · 🤖 AI · 📚 kamus · 📝 sesi · ✍️ analisis · 🌐 web saja',
    'Saring: `.tools kepenulisan` · `.tools ai` · `.tools lokal`',
    ...(fallback ? ['', '⚠️ Daftar cadangan, web lagi tidak terjangkau.'] : []),
  ].join('\n'), '🔤')]
  for (const [cat, list] of Object.entries(byCat)) {
    parts.push(panel(CAT_ICON[cat] || '🔹', cat, list.map(t => {
      const ex = exampleOf(t)
      return cmdLine(`.tool ${t.slug}${ex ? ' ' + ex : ''}`,
        `${MODE_BADGE[modeOf(t)]} ${t.name}`)
    })))
  }
  if (!rows.length) parts.push(card('Tools AKSPEN',
    `Tidak ada tools cocok “${filter}”.\nLihat semua: \`.tools\``, '🔤'))
  return parts.join('\n\n')
}

let handler = async (m, { command, text }) => {
  const cmd = command.toLowerCase()
  if (cmd === 'tools') {
    const tools = await fetchRegistry()
    return m.reply(formatToolsMenu(tools, { fallback: registryIsFallback(), filter: text }))
  }
  if (cmd === 'tool') {
    const [slugRaw, ...rest] = (text || '').trim().split(/\s+/)
    const slug = (slugRaw || '').toLowerCase()
    if (!slug) return m.reply(usage('Tools AKSPEN', '.tools',
      'Lihat daftar tools + contohnya, lalu `.tool <slug> <input>`.'))
    const meta = WEB_TOOLS[slug]
    // Reply teks dipakai sebagai input, kecuali sesi (jawabannya
    // harus eksplisit, jangan sampai soal bot ikut terkirim).
    const input = rest.join(' ') || (meta?.mode === 'sesi' ? '' : m.quoted?.text || '')
    if (meta) return webTools.handle(m, slug, input)
    const tool = findTool(await fetchRegistry(), slug)
    if (!tool) return m.reply(usage('Tools AKSPEN', '.tools',
      `Slug “${slug}” tidak dikenal. Lihat daftar + contohnya di \`.tools\`.`))
    if (tool.kind === 'entries') {
      if (!input) return m.reply(usage(tool.name, `.tool ${tool.slug} ${exampleOf(tool)}`))
      const results = await searchEntries(tool.extra, input)
      return m.reply(DIFFERENTIATED_SLUGS.has(tool.slug)
        ? formatDifferentiatedEntries(tool.slug, input, results)
        : formatEntries(tool.name, input, results))
    }
    if (tool.kind === 'analisis' || tool.kind === 'ai') {
      // Registry baru: kind ai, extra = kind /bot/analyze
      // (analisis/dialog/narasi buat analisis-*, slug persis
      // buat tools AI lain). Kind analisis lama tetap diterima.
      const analyzeKind = tool.extra || tool.slug
      const minInput = ['analisis', 'dialog', 'narasi'].includes(analyzeKind) ? 50 : 1
      if (input.length < minInput) return m.reply(usage(tool.name,
        `.tool ${tool.slug} <teks>`, minInput > 1
          ? 'Minimal 50 karakter, atau reply teksnya.' : 'Isi inputnya dulu ya.'))
      await m.reply(loading(tool.name, '⏳ Lagi dianalisis AI AKSPEN, tunggu sebentar...'))
      try {
        const out = await analyze(analyzeKind, input)
        return m.reply(`${head('✍️', `${tool.name} AKSPEN`, 'Rubrik 5 aspek · bukti kutipan · saran revisi')}\n\n${out}${footer('Analisis AI, bukan penilaian admin AKSPEN')}`)
      } catch (e) {
        console.error(`[rinara] .tool ${slug} gagal: code=${e.code || '-'} status=${e.status || '-'}`)
        return m.reply(err(tool.name, e.code === 'ai_not_configured' || e.code === 'bot_not_configured'
          ? 'Analisis AI belum dikonfigurasi admin. Coba lagi nanti ya.'
          : 'Analisisnya gagal jalan. Coba lagi sebentar ya.'))
      }
    }
    if (tool.kind === 'hitung' || (tool.kind === 'local' && tool.slug === 'hitung-kata'))
      return handler(m, { command: 'hitung', text: input })
    return m.reply(card(tool.name, [
      tool.desc || 'Tools ini baru ada di web.',
      '', link('Buka di web AKSPEN', tool.url),
    ].join('\n'), '🌐'))
  }
  if (cmd === 'hitung') {
    const t = (text || m.quoted?.text || '').trim()
    if (!t) return m.reply(usage('Hitung Kata', '.hitung <teks>', 'Atau reply teksnya, lalu ketik `.hitung`.'))
    const words = t.split(/\s+/).filter(Boolean)
    const freq = {}
    for (const w of words) {
      const k = w.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, '')
      if (k) freq[k] = (freq[k] || 0) + 1
    }
    const repeated = Object.entries(freq).filter(([, n]) => n > 2).sort((a, b) => b[1] - a[1]).slice(0, 5)
    return m.reply(card('Hitung Kata', [
      row('Kata', words.length), row('Karakter', t.length),
      row('Kalimat', (t.match(/[.!?]+/g) || []).length || 1),
      ...(repeated.length ? ['', '*Kata berulang*',
        repeated.map(([w, n]) => bullet(`${w} — ${n}x`)).join('\n')] : []),
    ].join('\n'), '🔤'))
  }
  const q = (text || '').trim()
  const title = cmd[0].toUpperCase() + cmd.slice(1)
  if (!q) return m.reply(usage(`${title} AKSPEN`, `.${cmd} rindu`))
  const results = await searchEntries(TOOL_TYPES[cmd], q)
  return m.reply(formatEntries(title, q, results))
}
handler.help = ['tools [kategori]', 'tool <slug> <input>', 'kamus <kata>', 'idiom <ungkapan>', 'istilah <kata>', 'kolokasi <kata>', 'aksara <kata>', 'daerah <kata>', 'ipa <kata>', 'konjugasi <kata>', 'hitung <teks>']
handler.tags = ['akspen']
handler.command = /^(tools|tool|kamus|kosakata|idiom|peribahasa|istilah|kolokasi|aksara|daerah|ipa|fonetik|konjugasi|hitung)$/i
export default handler

// Tampilan Rinara-MD: bersih & singkat, enak dibaca di HP.
// Tanpa box/frame — judul tebal berikon, isi polos, satu baris
// per command: `.command` — deskripsi pendek.

export const LINE = '─'.repeat(14)

export const card = (title, body = '', icon = '🌙') =>
  `${icon} *${title}*${body ? `\n\n${body}` : ''}`

export const head = (icon, title, sub = '') =>
  `${icon} *${title}*${sub ? `\n_${sub}_` : ''}`

export const hero = (title, lines = []) => card(title, lines.join('\n'))

export const panel = (icon, title, lines = []) =>
  `${icon} *${title}*\n${lines.filter(Boolean).join('\n')}`

export const section = (icon, title) => `\n${icon} *${title}*`

export const cmd = (c, desc = '') => `\`${c}\`${desc ? ` — ${desc}` : ''}`
export const cmdLine = cmd

export const row = (label, value) => `${label}: *${value}*`
export const bullet = (text) => `• ${text}`

export const item = (i, title, meta = '', extra = '') =>
  `*${i}. ${title}*${meta ? `\n_${meta}_` : ''}${extra ? `\n${extra}` : ''}`

export const link = (label, url) => `*${label}*\n${url}`

export const bar = (value, max, width = 10) => {
  const filled = max > 0
    ? Math.round(Math.min(Math.max(value / max, 0), 1) * width) : 0
  return '▰'.repeat(filled) + '▱'.repeat(width - filled)
}

export const note = (t) => `_${t}_`
export const badge = (t) => `(${t})`

export const ok = (title, body = '') => card(title, body, '✓')
export const err = (title, body = '') => card(title, body, '⚠️')
export const loading = (title, body = '⏳ Lagi diproses, tunggu sebentar...') =>
  card(title, body, '⏳')

export const usage = (title, example, extra = '') =>
  card(title, `Cara pakai:\n\`${example}\`${extra ? `\n\n${extra}` : ''}`, '💡')

export const footer = (t) => `\n\n💡 ${t}`

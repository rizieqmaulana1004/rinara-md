// Sistem tampilan balasan Rinara-MD: satu gaya elegan AKSPEN buat semua
// permukaan (menu, tools, materi, novel, analisis, grup, premium, error).
// WhatsApp tidak punya warna teks; identitas navy diterjemahkan jadi
// bingkai garis, hierarki tegas, dan ikon hemat.
export const LINE = '─'.repeat(24)
export const card = (title, body = '') =>
  `╭─「 🌙 *${title}* 」\n${body ? body.split('\n').map(l => l ? `│ ${l}` : '│').join('\n') + '\n' : ''}╰${LINE}`
export const head = (icon, title, sub = '') =>
  `${icon} *${title}*${sub ? `\n_${sub}_` : ''}\n${LINE}`
export const section = (icon, title) => `\n${icon} *${title}*`
export const cmd = (c, desc = '') => `├ \`${c}\`${desc ? `\n│  ${desc}` : ''}`
export const row = (label, value) => `├ ${label}\n│  *${value}*`
export const item = (i, title, meta = '', extra = '') =>
  `*${i}. ${title}*${meta ? `\n   ${meta}` : ''}${extra ? `\n   ${extra}` : ''}`
export const note = t => `_${t}_`
export const ok = (title, body = '') => card(title, `✅ ${body}`.trim())
export const err = (title, body = '') => card(title, `⚠️ ${body}`.trim())
export const usage = (title, example, extra = '') =>
  card(title, `Cara pakai:\n\`${example}\`${extra ? `\n\n${extra}` : ''}`)
export const footer = t => `\n${LINE}\n_${t}_`

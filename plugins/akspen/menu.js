// Menu utama Rinara-MD: gambar header AKSPEN (og:image web) +
// caption ringkas, lalu menu teks panel-panel kategori. Mode bot
// (self/public) dan status user (owner/premium/free) ditandai di
// hero + caption, biar tidak ada yang bingung kenapa bot diam.
import { formatInfo, AKSPEN_WEB } from '../../lib/akspen.js'
import { isPremium } from '../../lib/premium.js'
import { config } from '../../config.js'
import { hero, panel, cmd, row } from '../../lib/ui.js'

export const MENU_IMAGE = `${AKSPEN_WEB}/opengraph-image`
export const modeLabel = (selfMode) => selfMode
  ? '🔒 Self (cuma owner yang direspon)'
  : '🌐 Public (semua bisa pakai)'
export const statusLabel = ({ isOwner = false, premium = false } = {}) =>
  isOwner ? '👑 Owner' : premium ? '⭐ Premium' : '🆓 Free'

export function buildMenu({ selfMode = config.selfMode, isOwner = false, premium = false } = {}) {
  return [
    hero('Rinara-MD', [`${modeLabel(selfMode)} · ${statusLabel({ isOwner, premium })}`]),
    panel('👤','Akun',[cmd('.daftar'),cmd('.tautkan email | password'),cmd('.akunku'),cmd('.info')]),
    panel('📚','Belajar',[cmd('.materi'),cmd('.baca 1'),cmd('.lanjut'),cmd('.tes 1'),cmd('.progres'),cmd('.novel kata')]),
    panel('🔤','Tools',[cmd('.tools'),cmd('.kamus rindu'),cmd('.eja teks','cek ejaan'),cmd('.ai tanya','Tanya AI'),cmd('.hitung teks')]),
    panel('✍️','Analisis',[cmd('.analisis teks','bab'),cmd('.dialog teks'),cmd('.narasi teks')]),
    panel('👥','Grup',[cmd('.tagall .hidetag'),cmd('.infogrup .listadmin'),cmd('.welcome .antilink'),cmd('.kick .add'),cmd('.open .close'),cmd('.linkgrup .del')]),
    panel('⭐','Premium',[cmd('.premium'),cmd('.limit')]),
    panel('👑','Owner',[cmd('.ping .self .public'),cmd('.addprem .listprem')]),
  ].join('\n\n')
}
export const MENU = buildMenu()

export const menuCaption = (opts = {}) => `🌙 *Rinara-MD* — Bot AKSPEN RUSA
Mode: ${modeLabel(opts.selfMode ?? config.selfMode)} · Status: ${statusLabel(opts)}`

let handler = async (m, { command, state, isOwner }) => {
  if (command === 'info') return m.reply(formatInfo())
  const opts = { selfMode: state?.selfMode ?? config.selfMode,
    isOwner: !!isOwner, premium: isPremium(m.sender) }
  // Gambar header dulu bila handler mendukung; gagal kirim gambar
  // (jaringan/URL) tidak boleh menggagalkan menu teksnya.
  if (typeof m.replyImage === 'function') {
    try { await m.replyImage(MENU_IMAGE, menuCaption(opts)) } catch { /* menu teks tetap jalan */ }
  }
  return m.reply(buildMenu(opts))
}
handler.help = ['menu', 'akspen', 'info']
handler.tags = ['akspen']
handler.command = /^(menu|akspen|info)$/i
export default handler

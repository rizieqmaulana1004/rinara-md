// Menu utama Rinara-MD: gambar header AKSPEN (og:image web) +
// caption ringkas, lalu menu teks panel-panel kategori. Mode bot
// (self/public) dan status user (owner/premium/free) ditandai di
// hero + caption, biar tidak ada yang bingung kenapa bot diam.
import { formatInfo, AKSPEN_WEB } from '../../lib/akspen.js'
import { isPremium } from '../../lib/premium.js'
import { config } from '../../config.js'
import { hero, panel, cmd, row } from '../../lib/ui.js'
import { GENERATORS } from '../../lib/generator.js'

export const MENU_IMAGE = `${AKSPEN_WEB}/opengraph-image`
export const modeLabel = (selfMode) => selfMode
  ? '🔒 Self (cuma owner yang direspon)'
  : '🌐 Public (semua bisa pakai)'
export const statusLabel = ({ isOwner = false, premium = false } = {}) =>
  isOwner ? '👑 Owner' : premium ? '⭐ Premium' : '🆓 Free'

export function buildMenu({ selfMode = config.selfMode, isOwner = false, premium = false } = {}) {
  return [
    hero('Rinara-MD', [
      '_Bot AKSPEN RUSA_ 🌙',
      'Komunitas Aksara Pena Seluruh Indonesia.',
      'Tools bahasa & kepenulisan dari WhatsApp.',
      'Baca materi & novel hanya di web AKSPEN.',
      '',
      row('Mode', modeLabel(selfMode)),
      row('Status kamu', statusLabel({ isOwner, premium })),
    ]),
    panel('👤', 'Akun', [
      cmd('.daftar', 'Bikin akun AKSPEN, sama kayak web'),
      cmd('.tautkan', 'Hubungkan nomor WA ke akun web'),
      cmd('.akunku', 'Akun yang tertaut ke nomor ini'),
      cmd('.putuskan', 'Putuskan tautan akun'),
      cmd('.info', 'Info komunitas & tautan resmi'),
    ]),
    panel('🔤', 'Tools Bahasa & Kepenulisan', [
      cmd('.tools', 'Semua 48 tools web, jalan di WA'),
      cmd('.eja <teks>', '⚡ Cek ejaan PUEBI/EYD lokal'),
      cmd('.ai <pertanyaan>', '🤖 Tanya AI AKSPEN'),
      cmd('.cefr mulai', '📝 Tes level bahasa Inggris A1–C1'),
      cmd('.kamus rindu', 'Arti kata'),
      cmd('.idiom besar kepala', 'Makna idiom'),
      cmd('.istilah pov', 'Istilah kepenulisan'),
      cmd('.hitung <teks>', 'Kata, karakter & kata berulang'),
    ]),
    panel('✍️', 'Analisis AI', [
      cmd('.analisis <teks>', 'Analisis bab, skor 5 aspek'),
      cmd('.dialog <teks>', 'Analisis dialog'),
      cmd('.narasi <teks>', 'Analisis narasi'),
      '│    _Atau reply teksnya, lalu ketik command._',
    ]),
    panel('⭐', 'Premium AI', [
      cmd('.generator', 'Menu generator AI khusus premium'),
      ...Object.entries(GENERATORS).map(([name, s]) => cmd(`.${name} <teks>`, s.desc)),
      '│    _Khusus premium · owner selalu bisa._',
    ]),
    panel('👥', 'Grup', [
      cmd('.infogrup · .listadmin · .totalchat · .sider'),
      cmd('.tagall · .hidetag · .tagadmin · .totag'),
      cmd('.polling · .vote · .upvote · .downvote · .checkvote'),
      cmd('.getbio · .react · .invite'),
      cmd('.welcome · .goodbye · .mute · .ephemeral'),
      cmd('.antilink · .antispam · .antitoxic · .listbadword'),
      cmd('.kick · .add · .promote · .demote'),
      cmd('.open · .close · .setname · .setdesc · .setpp'),
      cmd('.linkgrup · .resetlink · .acc · .del'),
      '│    _Pengaturan grup khusus admin._',
    ]),
    panel('🎮', 'Fun & Game', [
      cmd('.fun', 'Semua game & hiburan lokal'),
      cmd('.suit batu · .dadu · .ttt @lawan'),
      cmd('.tebakangka · .tebakkata · .kuissastra'),
      cmd('.truth · .dare · .quote · .pantun'),
      cmd('.ww buat', 'Werewolf grup 4-12 pemain'),
    ]),
    panel('⚔️', 'RPG & Store', [
      cmd('.rpg · .bal · .daily · .kerja'),
      cmd('.berburu · .mancing · .nambang · .adv'),
      cmd('.inv · .toko · .beli · .jual · .tf'),
      cmd('.menfess 628xx|pesan', 'Pesan anonim aman, chat pribadi'),
      cmd('.store', 'Katalog store komunitas'),
    ]),
    panel('🕌', 'Islami & Info', [
      cmd('.islami', 'Menu islami lengkap'),
      cmd('.asmaulhusna · .doa · .dzikir'),
      cmd('.hijriah · .kiblat -6.2 106.8'),
      cmd('.tanggal · .runtime · .rules · .faq'),
    ]),
    panel('🧰', 'Konverter Lokal', [
      cmd('.konverter', 'Semua konverter tanpa API luar'),
      cmd('.sticker', 'Gambar/video jadi sticker · .toimg sebaliknya'),
      cmd('.kalkulator · .suhu · .satuan · .terbilang'),
      cmd('.base64 · .binary · .morse · .hash'),
      cmd('.password · .uuid · .sertifikat'),
    ]),
    panel('🌐', 'Scrape & Downloader', [
      cmd('.scrape', 'Semua fitur scrape tanpa API key'),
      cmd('.tt · .yt · .ig · .fb <link>'),
      cmd('.gempa · .wiki · .lirik · .pinterest'),
      cmd('.komiku · .otakudesu · .kusonime'),
    ]),
    panel('⭐', 'Premium & Limit', [
      cmd('.premium', 'Cek status premium'),
      cmd('.limit', 'Sisa limit hari ini'),
      '│    Free 20 command/hari · analisis/AI 3/hari',
      '│    Premium tanpa limit · analisis 24.000 karakter · Generator AI',
    ]),
    ...(isOwner ? [panel('👑', 'Owner', [
      cmd('.ping · .self · .public · .restart'),
      cmd('.addprem · .delprem · .listprem'),
    ])] : []),
  ].join('\n\n')
}
export const MENU = buildMenu()

export const menuCaption = (opts = {}) => [
  '🌙 *RINARA-MD — Bot AKSPEN RUSA*',
  'Komunitas Aksara Pena Seluruh Indonesia.',
  'Tools bahasa & kepenulisan dari WhatsApp. Baca materi & novel hanya di web.',
  '',
  `▸ Mode — *${modeLabel(opts.selfMode ?? config.selfMode)}*`,
  `▸ Status kamu — *${statusLabel(opts)}*`,
  '',
  'Menu lengkapnya di pesan berikutnya 👇',
].join('\n')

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

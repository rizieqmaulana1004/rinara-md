import { formatInfo } from '../../lib/akspen.js'
import { card, section, cmd } from '../../lib/ui.js'

export const MENU = card('RINARA-MD', [
  '_Bot AKSPEN RUSA_',
  'Komunitas Aksara Pena Seluruh Indonesia.',
  'Belajar bahasa & kepenulisan, langsung dari WhatsApp.',
  section('👤','Akun'),
  cmd('.daftar','Bikin akun AKSPEN, sama kayak web'),
  cmd('.tautkan email | password','Hubungkan nomor WA ke akun web (chat pribadi)'),
  cmd('.akunku','Akun yang tertaut ke nomor ini'),
  cmd('.putuskan','Putuskan tautan akun'),
  cmd('.info','Info komunitas & tautan resmi'),
  section('📚','Belajar'),
  cmd('.materi [kata]','Daftar materi bernomor · contoh: `.materi dialog`'),
  cmd('.baca <nomor>','Baca isi materi per bagian, .lanjut buat berikutnya'),
  cmd('.tes <nomor>','Tes Pemahaman, jawab A/B/C/D atau 1-4'),
  cmd('.progres','Progres belajar & badge kamu'),
  cmd('.novel [kata]','Novel member · contoh: `.novel anthophila`'),
  section('🔤','Tools Bahasa'),
  cmd('.tools','Semua tools web, otomatis terbaru'),
  cmd('.kamus <kata>','Arti kata · contoh: `.kamus rindu`'),
  cmd('.idiom <ungkapan>','Makna idiom · contoh: `.idiom besar kepala`'),
  cmd('.istilah <kata>','Istilah khusus'),
  cmd('.kolokasi <kata>','Pasangan kata alami'),
  cmd('.aksara <kata>','Aksara daerah'),
  cmd('.daerah <kata>','Bahasa daerah'),
  cmd('.ipa <kata>','Pelafalan fonetik'),
  cmd('.konjugasi <kata>','Bentuk kata kerja'),
  cmd('.hitung <teks>','Kata, karakter & kata berulang'),
  section('✍️','Analisis AI'),
  cmd('.analisis <teks>','Analisis bab, skor 5 aspek'),
  cmd('.dialog <teks>','Analisis dialog'),
  cmd('.narasi <teks>','Analisis narasi'),
  '   _Atau reply teksnya, lalu ketik command._',
  section('👥','Grup'),
  cmd('.infogrup · .listadmin · .totalchat'),
  cmd('.tagall · .hidetag · .tagadmin · .polling'),
  cmd('.welcome · .goodbye · .antilink · .antispam'),
  cmd('.kick · .add · .promote · .demote'),
  cmd('.open · .close · .setname · .setdesc · .setpp'),
  cmd('.linkgrup · .resetlink · .acc · .del'),
  '   _Pengaturan grup khusus admin._',
  section('⭐','Premium'),
  cmd('.premium','Cek status premium'),
  cmd('.limit','Sisa limit hari ini'),
  '   Free 20 command/hari · analisis 3/hari',
  '   Premium tanpa limit · analisis 24.000 karakter',
  section('👑','Owner'),
  cmd('.ping · .self · .public · .restart'),
  cmd('.addprem · .delprem · .listprem'),
].join('\n'))

let handler = async (m, { command }) => {
  if (command === 'info') return m.reply(formatInfo())
  return m.reply(MENU)
}
handler.help = ['menu', 'akspen', 'info']
handler.tags = ['akspen']
handler.command = /^(menu|akspen|info)$/i
export default handler

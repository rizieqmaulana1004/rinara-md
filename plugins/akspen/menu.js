import { AKSPEN_WEB, formatInfo } from '../../lib/akspen.js'

export const MENU = `🌙 *Rinara-MD — Bot AKSPEN RUSA*
${AKSPEN_WEB}

*👤 Akun*
*.daftar* — bikin akun AKSPEN (sama kayak web)

*📚 Belajar*
*.materi [kata]* — daftar/cari materi
*.novel [kata]* — novel member terbaru/cari
*.info* — info komunitas + link

*🛠️ Tools Bahasa & Kepenulisan*
*.kamus <kata>* · *.idiom <ungkapan>*
*.istilah <kata>* · *.kolokasi <kata>*
*.aksara <kata>* · *.daerah <kata>*
*.ipa <kata>* · *.konjugasi <kata>*
*.hitung <teks>* — kata, karakter, kata berulang

*✍️ Analisis AI*
*.analisis <teks>* — analisis bab
*.dialog <teks>* — analisis dialog
*.narasi <teks>* — analisis narasi
(bisa reply teks lalu ketik command-nya)

*👥 Grup*
*.infogrup* · *.listadmin* · *.totalchat*
Admin: *.tagall* · *.hidetag* · *.tagadmin* · *.polling*
*.welcome on/off* · *.setwelcome <teks>*
*.goodbye on/off* · *.setbye <teks>*
*.antilink on/off* · *.antispam on/off*
*.kick/add/promote/demote @nomor*
*.open* · *.close* · *.opentime/closetime HH:MM*
*.setname* · *.setdesc* · *.setpp* · *.delpp*
*.linkgrup* · *.resetlink* · *.acc* · *.autoacc on/off* · *.del*

*⭐ Premium*
*.premium* — cek status · *.limit* — sisa limit hari ini
Free: 20 command/hari, analisis 3/hari.
Premium: tanpa limit, analisis maks 24.000 karakter, jeda 3 detik.

*👑 Owner*
*.ping* · *.self* · *.public* · *.restart*
*.addprem <nomor> <hari>* · *.delprem <nomor>* · *.listprem*

Tools lengkap di web: ${AKSPEN_WEB}/tools`

let handler = async (m, { command }) => {
  if (command === 'info') return m.reply(formatInfo())
  return m.reply(MENU)
}
handler.help = ['menu', 'akspen', 'info']
handler.tags = ['akspen']
handler.command = /^(menu|akspen|info)$/i
export default handler

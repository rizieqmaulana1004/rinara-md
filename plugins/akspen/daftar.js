import { parseDaftar, registerAkspen, daftarAllowed } from '../../lib/register.js'
import { AKSPEN_WEB } from '../../lib/akspen.js'

const CARA = `*Daftar Akun AKSPEN RUSA* 📚
Akun bot = akun web yang sama.

Kirim di *chat pribadi* bot ini (jangan di grup):
*.daftar Nama Lengkap | username | email | password*

Contoh:
.daftar Rina Amelia | rina.amelia | rina@email.com | passwordkuat123

Sesudah daftar, email verifikasi dikirim ke email kamu — klik link-nya, lalu login di ${AKSPEN_WEB}/login pakai email + password yang sama.

⚠️ Hapus pesan berisi password sesudah terkirim.`

let handler = async (m, { text }) => {
  if (m.isGroup) return m.reply('Daftar lewat chat pribadi bot ya, jangan di grup (ada password).')
  const data = parseDaftar(text)
  if (!data) return m.reply(CARA)
  if (!daftarAllowed(m.sender)) return m.reply('Terlalu sering mencoba daftar, tunggu 1 jam ya.')
  const result = await registerAkspen(data)
  if (!result.ok) return m.reply(`❌ ${result.message}`)
  return m.reply(`✅ Akun *@${result.username}* berhasil dibuat!\n\n1. Cek email *${data.email}* (termasuk spam), klik link verifikasi.\n2. Login di ${AKSPEN_WEB}/login\n\nHapus pesan password kamu di chat ini ya.`)
}
handler.help = ['daftar']
handler.tags = ['akspen']
handler.command = /^(daftar|register)$/i
export default handler

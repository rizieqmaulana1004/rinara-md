import { parseDaftar, registerAkspen, daftarAllowed } from '../../lib/register.js'
import { AKSPEN_WEB } from '../../lib/akspen.js'
import { card, err, ok } from '../../lib/ui.js'

const CARA = card('Daftar Akun AKSPEN', [
  'Akun bot = akun web yang sama.',
  'Kirim di *chat pribadi* bot, jangan di grup.',
  '',
  '`.daftar Nama | username | email | password`',
  '',
  '*Contoh*',
  '`.daftar Rina Amelia | rina.amelia |`',
  '`.rina@email.com | passwordkuat123`',
  '',
  'Sesudah daftar, klik link verifikasi',
  'yang dikirim ke email kamu.',
  '',
  '⚠️ Hapus pesan berisi password sesudah terkirim.',
].join('\n'))

let handler = async (m, { text }) => {
  if (m.isGroup) return m.reply(err('Daftar Akun','Daftar lewat chat pribadi bot ya, jangan di grup. Ada password soalnya.'))
  const data = parseDaftar(text)
  if (!data) return m.reply(CARA)
  if (!daftarAllowed(m.sender)) return m.reply(err('Daftar Akun','Terlalu sering mencoba daftar.\nTunggu 1 jam, lalu coba lagi ya.'))
  const result = await registerAkspen(data)
  if (!result.ok) return m.reply(err('Daftar Akun',result.message))
  return m.reply(ok('Akun Berhasil Dibuat',`Username *@${result.username}*\n\n1. Cek email *${data.email}*, termasuk spam.\n2. Klik link verifikasi.\n3. Login di web AKSPEN pakai email + password yang sama.\n\n⚠️ Hapus pesan password kamu di chat ini ya.`))
}
handler.help = ['daftar']
handler.tags = ['akspen']
handler.command = /^(daftar|register)$/i
export default handler

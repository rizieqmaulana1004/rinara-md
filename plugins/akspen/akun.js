// Tautkan nomor WA ke akun web AKSPEN, cek, putuskan.
// Baca materi & novel hanya di web, bukan di bot.
import { akun } from '../../lib/akun.js'

let handler = async (m, ctx) => akun.handleCommand(m, ctx)
handler.help = ['tautkan email | password', 'akunku', 'putuskan']
handler.tags = ['akspen']
handler.command = /^(tautkan|akunku|putuskan)$/i
export default handler

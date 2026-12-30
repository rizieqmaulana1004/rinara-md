// Novel member AKSPEN. Materi pindah ke plugins/akspen/belajar.js
// (daftar bernomor + baca isi + tes), file ini khusus novel.
import { listNovels, formatNovels } from '../../lib/akspen.js'

let handler = async (m, { text }) => {
  return m.reply(formatNovels(await listNovels(24), (text || '').trim()))
}
handler.help = ['novel [kata]']
handler.tags = ['akspen']
handler.command = /^novel$/i
export default handler

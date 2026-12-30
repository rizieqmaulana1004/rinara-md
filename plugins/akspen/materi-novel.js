import { listMaterials, formatMaterials, listNovels, formatNovels } from '../../lib/akspen.js'

let handler = async (m, { command, text }) => {
  const q = (text || '').trim()
  if (command.toLowerCase() === 'materi') {
    return m.reply(formatMaterials(await listMaterials(), q))
  }
  return m.reply(formatNovels(await listNovels(24), q))
}
handler.help = ['materi [kata]', 'novel [kata]']
handler.tags = ['akspen']
handler.command = /^(materi|novel)$/i
export default handler

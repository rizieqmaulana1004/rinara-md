// Belajar AKSPEN versi WA: .materi bernomor, .baca/.lanjut isi materi
// per bagian, .tes Tes Pemahaman (jawab A/B/C/D atau 1-4 via chat
// biasa, ditangani handler), .progres, .tautkan/.akunku/.putuskan.
import { belajar } from '../../lib/belajar.js'

let handler = async (m, ctx) => belajar.handleCommand(m, ctx)
handler.help = ['materi [kata]', 'baca <nomor/slug>', 'lanjut', 'tes <nomor/slug>',
  'progres', 'tautkan email | password', 'akunku', 'putuskan', 'batal']
handler.tags = ['akspen']
handler.command = /^(materi|baca|lanjut|tes|progres|tautkan|akunku|putuskan|batal)$/i
export default handler

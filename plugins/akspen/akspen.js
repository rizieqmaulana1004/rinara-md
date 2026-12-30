import { searchEntries, formatEntries, TYPES, AKSPEN_WEB } from '../../lib/akspen.js'

const MENU = `*Tools AKSPEN RUSA* 📚
Web belajar: ${AKSPEN_WEB}/tools

*.kamus <kata>* — kosakata & makna
*.idiom <ungkapan>* — idiom, peribahasa, majas
*.istilah <kata>* — istilah kepenulisan
*.kolokasi <kata>* — pasangan kata lazim
*.aksara <kata>* — aksara Nusantara
*.daerah <kata>* — bahasa daerah
*.ipa <kata>* — fonetik IPA
*.konjugasi <kata>* — konjugasi kata kerja
*.hitung <teks>* — hitung kata & karakter
*.analisis <teks>* — analisis bab (AI)
*.dialog <teks>* — analisis dialog (AI)
*.narasi <teks>* — analisis narasi (AI)
*.akspen* — menu ini

Tools lain (cek ejaan, tesaurus, dll) ada di web: ${AKSPEN_WEB}/tools`

let handler = async (m, { command, text }) => {
  const cmd = command.toLowerCase()
  if (cmd === 'akspen' || cmd === 'toolsakspen') return m.reply(MENU)
  if (cmd === 'hitung') {
    const t = (text || m.quoted?.text || '').trim()
    if (!t) return m.reply('Kirim teksnya: *.hitung <teks>* atau reply teks dengan *.hitung*')
    const words = t.split(/\s+/).filter(Boolean)
    const freq = {}
    for (const w of words) { const k = w.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, ''); if (k) freq[k] = (freq[k] || 0) + 1 }
    const repeated = Object.entries(freq).filter(([, n]) => n > 2).sort((a, b) => b[1] - a[1]).slice(0, 5)
    return m.reply(`*Hitung Kata AKSPEN*\n\nKata: ${words.length}\nKarakter: ${t.length}\nKalimat: ${(t.match(/[.!?]+/g) || []).length || 1}` +
      (repeated.length ? `\nKata berulang: ${repeated.map(([w, n]) => `${w} (${n}x)`).join(', ')}` : ''))
  }
  const type = TYPES[cmd]
  const q = (text || '').trim()
  if (!q) return m.reply(`Contoh: *.${cmd} rindu*`)
  const results = await searchEntries(type, q)
  return m.reply(formatEntries(cmd[0].toUpperCase() + cmd.slice(1), q, results))
}
handler.help = ['akspen', 'kamus <kata>', 'idiom <ungkapan>', 'istilah <kata>', 'kolokasi <kata>', 'aksara <kata>', 'daerah <kata>', 'ipa <kata>', 'konjugasi <kata>', 'hitung <teks>', 'analisis <teks>', 'dialog <teks>', 'narasi <teks>']
handler.tags = ['akspen']
handler.command = /^(akspen|toolsakspen|kamus|kosakata|idiom|peribahasa|istilah|kolokasi|aksara|daerah|ipa|fonetik|konjugasi|hitung)$/i
export default handler

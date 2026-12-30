// Fun & game lokal Rinara-MD (gaya bot premium, versi aman):
// cek persen, suit, tic-tac-toe, tebak-tebakan, truth/dare aman,
// quote/fakta/pantun/sajak lokal, werewolf sederhana sesi grup.
// Tanpa API luar, tanpa NSFW/stalk/spam. Logic di lib/fun.js.
import { card, err, usage, bar, row, bullet } from '../../lib/ui.js'
import {
  CHECKS, checkResult, matchPercent, matchVerdict, SUIT, suitResult,
  rollDice, flipCoin, slotSpin, eightBall, yesNo, pick, randInt,
  createTTT, tttMove, botMove, renderBoard, createGuessNumber, guessNumber,
  createWordGame, guessWord, wordHint, createQuiz, createRiddle,
  TRUTHS, DARES, QUOTES, FACTS, PANTUN, JOKES, PRAISES, SPIRITS,
  randomSajak, babyName, zodiac, shio, sessions, getSession,
  createWerewolf, wwJoin, wwStart, wwNightAction,
  wwResolveNight, wwVote, wwResolveVote, wwAliveByRole, findWerewolfByPlayer,
  WW_MIN, WW_MAX,
} from '../../lib/fun.js'

const num = (jid) => String(jid || '').split('@')[0].split(':')[0]
const tag = (jid) => `@${num(jid)}`
const clean = (s, max = 40) => String(s || '').replace(/[*_~`]/g, '').trim().slice(0, max)
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })

// Kirim teks + mention asli WA kalau ada target; fallback reply biasa.
const send = (m, conn, text, mentions = []) =>
  mentions.length && conn?.sendMessage
    ? conn.sendMessage(m.chat, { text, mentions }, { quoted: m.raw })
    : m.reply(text)

// Target cek: mention > orang yang di-reply > nama ketikan > pengirim.
function targetOf(m, text) {
  const mentioned = m.mentionedJid?.[0]
  if (mentioned) return { jid: mentioned, label: tag(mentioned), seed: num(mentioned) }
  if (m.quoted?.sender) return { jid: m.quoted.sender, label: tag(m.quoted.sender), seed: num(m.quoted.sender) }
  const name = clean(text)
  if (name) return { jid: null, label: `*${name}*`, seed: name.toLowerCase() }
  return { jid: m.sender, label: tag(m.sender), seed: num(m.sender) }
}

const suitStreak = new Map() // sender -> {menang, seri, kalah}

const MENU = [
  ['🎲 *Cek Persen*', '.ganteng .cantik .imut .keren .pinter .rajin .hoki .bucin .jomblo .setia .baik .kaya .sultan .gabut .wibu .nolep [@orang/nama]'],
  ['💞 *Jodoh*', '.jodoh @a @b — kecocokan dua orang/nama'],
  ['✊ *Suit*', '.suit batu|gunting|kertas · .dadu [sisi] · .koin · .slot · .bola8 <tanya> · .apakah <...> · .pilih a|b|c · .acakangka 1 100 · .siapa <pertanyaan> (grup)'],
  ['❌ *Tic-Tac-Toe*', '.ttt @lawan / .ttt bot · lawan: .ttt terima · jalan: .ttt 1-9 · .ttt nyerah'],
  ['🔢 *Tebak-tebakan*', '.tebakangka · .tebakkata · .kuissastra · .tekateki (jawab pakai command yang sama)'],
  ['🎭 *Truth/Dare*', '.truth · .dare · .tod (aman semua umur)'],
  ['📜 *Bacaan Lokal*', '.quote · .fakta · .pantun · .sajak · .joke · .pujian · .semangat'],
  ['👶 *Nama & Ramalan Hiburan*', '.namabayi laki|perempuan [awalan] · .zodiak 17/08 · .shio 2005'],
  ['🐺 *Werewolf* (grup)', '.ww buat · .ww gabung · .ww mulai · .ww vote @orang · aksi malam lewat chat pribadi ke bot'],
]

let handler = async (m, { conn, command, text = '', isAdmin = false, groupMetadata = null }) => {
  const cmd = command.toLowerCase()
  const arg = String(text || '').trim()
  const args = arg.split(/\s+/).filter(Boolean)
  const sub = (args[0] || '').toLowerCase()

  if (cmd === 'fun' || cmd === 'game') {
    return m.reply(card('Fun & Game', MENU.map(([t, d]) => `${t}\n${d}`).join('\n\n'), '🎮'))
  }

  // ----- cek persen -----
  if (CHECKS[cmd]) {
    const t = targetOf(m, arg.replace(/@\d+/g, ''))
    const r = checkResult(cmd, `${t.seed}:${today()}`)
    return send(m, conn, card(`${r.icon} Cek ${r.label}`, [
      `${t.label}`, '',
      `${bar(r.percent, 100)} *${r.percent}%*`, '',
      `_${r.verdict}_`, '', '_Hasil hiburan, berubah tiap hari._',
    ].join('\n'), '🎲'), t.jid ? [t.jid] : [])
  }
  if (cmd === 'rate') {
    if (!arg) return m.reply(usage('Rate', '.rate <sesuatu>', 'Contoh: `.rate masakan ibu`'))
    const p = checkResult('keren', `rate:${arg.toLowerCase()}:${today()}`).percent
    return m.reply(card('⭐ Rate', [`*${clean(arg, 60)}*`, '', `${bar(p, 100)} *${p}/100*`].join('\n'), '⭐'))
  }
  if (cmd === 'jodoh') {
    const mentions = m.mentionedJid || []
    let a, b, jids = []
    if (mentions.length >= 2) { [a, b] = mentions.map(tag); jids = mentions.slice(0, 2) }
    else if (mentions.length === 1) { a = tag(m.sender); b = tag(mentions[0]); jids = [m.sender, mentions[0]] }
    else {
      const parts = arg.split(/\s+(?:dan|dengan|&|\+)\s+/i).map(s => clean(s)).filter(Boolean)
      if (parts.length < 2)
        return m.reply(usage('Jodoh', '.jodoh @orang1 @orang2', 'Atau ketik nama: `.jodoh Budi dan Sari`'))
      ;[a, b] = parts.map(s => `*${s}*`)
    }
    const p = matchPercent(a.replace(/[@*]/g, ''), b.replace(/[@*]/g, ''), today())
    return send(m, conn, card('💞 Kecocokan', [
      `${a} ❤️ ${b}`, '', `${bar(p, 100)} *${p}%*`, '', `_${matchVerdict(p)}_`,
      '', '_Hiburan saja, jodoh tetap usaha dan doa._',
    ].join('\n'), '💞'), jids)
  }

  // ----- suit & acak -----
  if (cmd === 'suit') {
    if (!SUIT[sub]) return m.reply(usage('Suit', '.suit batu', 'Pilihan: `batu` · `gunting` · `kertas`'))
    const bot = pick(Object.keys(SUIT))
    const result = suitResult(sub, bot)
    const s = suitStreak.get(m.sender) || { menang: 0, seri: 0, kalah: 0 }
    s[result]++; suitStreak.set(m.sender, s)
    const label = { menang: 'Kamu menang! 🎉', seri: 'Seri! 🤝', kalah: 'Bot menang! 🤖' }[result]
    return m.reply(card('✊ Suit', [
      `Kamu ${SUIT[sub]} *${sub}* vs Bot ${SUIT[bot]} *${bot}*`, '',
      `*${label}*`, '',
      row('Skor kamu', `${s.menang} menang · ${s.seri} seri · ${s.kalah} kalah`),
    ].join('\n'), '✊'))
  }
  if (cmd === 'dadu') {
    const sides = Math.min(1000, Math.max(2, parseInt(sub) || 6))
    return m.reply(card('🎲 Dadu', `Dadu ${sides} sisi berhenti di angka *${rollDice(sides)}*`, '🎲'))
  }
  if (cmd === 'koin') return m.reply(card('🪙 Lempar Koin', `Hasilnya: *${flipCoin()}*`, '🪙'))
  if (cmd === 'slot') {
    const { reels, kind } = slotSpin()
    const msg = kind === 'jackpot' ? 'JACKPOT! 🎉🎉🎉' : kind === 'pair' ? 'Dua sama, lumayan! ✨' : 'Zonk, coba lagi ya.'
    return m.reply(card('🎰 Slot', [`[ ${reels.join(' | ')} ]`, '', `*${msg}*`, '', '_Tanpa taruhan, murni hiburan._'].join('\n'), '🎰'))
  }
  if (cmd === 'bola8') {
    if (!arg) return m.reply(usage('Bola 8 Ajaib', '.bola8 apakah aku lulus ujian?'))
    return m.reply(card('🎱 Bola 8 Ajaib', [`_${clean(arg, 100)}_`, '', `*${eightBall()}*`].join('\n'), '🎱'))
  }
  if (cmd === 'apakah') {
    if (!arg) return m.reply(usage('Apakah', '.apakah besok hujan?'))
    return m.reply(card('❓ Apakah', [`_${clean(arg, 100)}_`, '', `*${yesNo()}*`].join('\n'), '❓'))
  }
  if (cmd === 'pilih') {
    const options = arg.split(/\||,|\s+atau\s+/i).map(s => clean(s, 60)).filter(Boolean)
    if (options.length < 2) return m.reply(usage('Pilih', '.pilih bakso|mie ayam|sate'))
    return m.reply(card('🎯 Pilihan Bot', [
      options.map(o => bullet(o)).join('\n'), '', `Bot memilih: *${pick(options)}*`,
    ].join('\n'), '🎯'))
  }
  if (cmd === 'acakangka') {
    let [min, max] = [parseInt(args[0]), parseInt(args[1])]
    if (Number.isNaN(min) || Number.isNaN(max)) { min = 1; max = 100 }
    if (min > max) [min, max] = [max, min]
    min = Math.max(-1e9, min); max = Math.min(1e9, max)
    return m.reply(card('🔢 Angka Acak', `Antara ${min}–${max}: *${randInt(min, max)}*`, '🔢'))
  }
  if (cmd === 'siapa') {
    if (!m.isGroup) return m.reply(err('Siapa', 'Command ini khusus di grup.'))
    const parts = (groupMetadata?.participants || []).map(p => p.id).filter(Boolean)
    if (!parts.length) return m.reply(err('Siapa', 'Daftar member grup belum terbaca, coba lagi.'))
    const chosen = pick(parts)
    const q = clean(arg, 100) || 'yang paling beruntung hari ini'
    return send(m, conn, card('🎯 Siapa', [`_${q}_`, '', `Jawabannya: ${tag(chosen)} 🎉`].join('\n'), '🎯'), [chosen])
  }

  // ----- tic-tac-toe -----
  if (cmd === 'ttt' || cmd === 'tictactoe') {
    const game = getSession(sessions.ttt, m.chat)
    const boardMsg = (g, extra = '') => card('❌ Tic-Tac-Toe', [
      `${tag(g.players.X)} ❌ vs ${g.vsBot ? '🤖 Bot' : tag(g.players.O)} ⭕`, '',
      renderBoard(g.board), '', extra,
    ].filter(Boolean).join('\n'), '❌')
    const mentionsOf = (g) => [g.players.X, g.players.O].filter(j => j && j !== 'bot')

    if (sub === 'bot' || (!arg && !game)) {
      if (game && game.status !== 'selesai')
        return send(m, conn, boardMsg(game, '_Masih ada permainan berjalan. `.ttt nyerah` buat berhenti._'), mentionsOf(game))
      const g = createTTT(m.sender, 'bot', { vsBot: true })
      sessions.ttt.set(m.chat, g)
      return send(m, conn, boardMsg(g, 'Kamu ❌ jalan duluan. Ketik `.ttt <1-9>`.'), [m.sender])
    }
    if (m.mentionedJid?.length) {
      if (game && game.status !== 'selesai')
        return m.reply(err('Tic-Tac-Toe', 'Masih ada permainan berjalan di chat ini. Selesaikan dulu atau `.ttt nyerah`.'))
      const foe = m.mentionedJid[0]
      if (foe === m.sender) return m.reply(err('Tic-Tac-Toe', 'Tidak bisa menantang diri sendiri. Lawan bot saja: `.ttt bot`'))
      const g = createTTT(m.sender, foe)
      sessions.ttt.set(m.chat, g)
      return send(m, conn, card('❌ Tic-Tac-Toe',
        `${tag(m.sender)} menantang ${tag(foe)}!\n\n${tag(foe)}, ketik \`.ttt terima\` buat main atau \`.ttt tolak\`.`, '❌'),
        [m.sender, foe])
    }
    if (!game) return m.reply(usage('Tic-Tac-Toe', '.ttt @lawan', 'Atau lawan bot: `.ttt bot`'))
    if (sub === 'terima') {
      if (game.status !== 'menunggu' || game.players.O !== m.sender)
        return m.reply(err('Tic-Tac-Toe', 'Tidak ada tantangan buat kamu saat ini.'))
      game.status = 'main'
      return send(m, conn, boardMsg(game, `${tag(game.players.X)} ❌ jalan duluan: \`.ttt <1-9>\``), mentionsOf(game))
    }
    if (sub === 'tolak' || sub === 'batal' || sub === 'nyerah') {
      if (![game.players.X, game.players.O].includes(m.sender))
        return m.reply(err('Tic-Tac-Toe', 'Kamu bukan pemain di permainan ini.'))
      sessions.ttt.delete(m.chat)
      const winner = sub === 'nyerah' && game.status === 'main'
        ? (game.players.X === m.sender ? game.players.O : game.players.X) : null
      return send(m, conn, card('❌ Tic-Tac-Toe',
        winner ? `${tag(m.sender)} menyerah. ${winner === 'bot' ? '🤖 Bot' : tag(winner)} menang! 🎉`
          : 'Permainan dibatalkan.', '❌'),
        [m.sender, winner].filter(j => j && j !== 'bot'))
    }
    const pos = parseInt(sub)
    if (!pos) return send(m, conn, boardMsg(game,
      game.status === 'menunggu' ? '_Menunggu lawan menerima tantangan._'
        : `Giliran ${game.turn === 'X' ? '❌' : '⭕'} ${game.vsBot && game.turn === 'O' ? '🤖 Bot' : tag(game.players[game.turn])}: \`.ttt <1-9>\``),
      mentionsOf(game))
    const r = tttMove(game, m.sender, pos)
    if (!r.ok) return m.reply(err('Tic-Tac-Toe', {
      'belum-mulai': 'Permainan belum dimulai, lawan harus `.ttt terima` dulu.',
      'bukan-pemain': 'Kamu bukan pemain di permainan ini.',
      'bukan-giliran': 'Sabar, belum giliranmu.',
      'terisi': 'Kotak itu sudah terisi, pilih yang lain.',
      'posisi': 'Pilih angka 1-9.',
    }[r.reason] || 'Langkah tidak valid.'))
    if (game.vsBot && game.status === 'main') {
      const bp = botMove(game.board, 'O')
      if (bp) tttMove(game, 'bot', bp)
    }
    if (game.status === 'selesai') {
      sessions.ttt.delete(m.chat)
      const w = game.winner
      return send(m, conn, boardMsg(game,
        w === 'seri' ? '*Seri!* 🤝 Permainan yang seimbang.'
          : `*${game.players[w] === 'bot' ? '🤖 Bot' : tag(game.players[w])} menang!* 🎉`),
        mentionsOf(game))
    }
    return send(m, conn, boardMsg(game,
      `Giliran ${game.turn === 'X' ? '❌' : '⭕'} ${tag(game.players[game.turn])}: \`.ttt <1-9>\``),
      mentionsOf(game))
  }

  // ----- tebak angka -----
  if (cmd === 'tebakangka') {
    let game = getSession(sessions.angka, m.chat)
    if (sub === 'nyerah') {
      if (!game) return m.reply(err('Tebak Angka', 'Belum ada permainan berjalan. Mulai: `.tebakangka`'))
      sessions.angka.delete(m.chat)
      return m.reply(card('🔢 Tebak Angka', `Menyerah ya. Angkanya adalah *${game.answer}*. Main lagi: \`.tebakangka\``, '🔢'))
    }
    if (!game) {
      game = createGuessNumber()
      sessions.angka.set(m.chat, game)
      return m.reply(card('🔢 Tebak Angka', [
        'Bot memikirkan angka *1–100*.', `Kamu punya *${game.maxAttempts} kesempatan*.`, '',
        'Tebak pakai `.tebakangka <angka>`, menyerah: `.tebakangka nyerah`',
      ].join('\n'), '🔢'))
    }
    const n = parseInt(sub)
    if (!n) return m.reply(card('🔢 Tebak Angka',
      `Permainan berjalan, sudah ${game.attempts} tebakan. Tebak: \`.tebakangka <1-100>\``, '🔢'))
    const r = guessNumber(game, n)
    if (!r.ok) return m.reply(err('Tebak Angka', 'Tebakan harus angka 1–100.'))
    if (r.result === 'tepat') {
      sessions.angka.delete(m.chat)
      return m.reply(card('🔢 Tebak Angka', `🎉 *Tepat!* Angkanya ${game.answer}, ketebak dalam ${game.attempts} kali tebakan.`, '🔢'))
    }
    if (r.result === 'habis') {
      sessions.angka.delete(m.chat)
      return m.reply(card('🔢 Tebak Angka', `Kesempatan habis! Angkanya adalah *${game.answer}*. Coba lagi: \`.tebakangka\``, '🔢'))
    }
    return m.reply(card('🔢 Tebak Angka',
      `${n} masih *terlalu ${r.result === 'kurang' ? 'kecil ⬆️' : 'besar ⬇️'}*. Sisa ${r.sisa} kesempatan.`, '🔢'))
  }

  // ----- tebak kata -----
  if (cmd === 'tebakkata') {
    let game = getSession(sessions.kata, m.chat)
    if (sub === 'nyerah') {
      if (!game) return m.reply(err('Tebak Kata', 'Belum ada permainan berjalan. Mulai: `.tebakkata`'))
      sessions.kata.delete(m.chat)
      return m.reply(card('🔤 Tebak Kata', `Menyerah ya. Jawabannya *${game.kata}*. Main lagi: \`.tebakkata\``, '🔤'))
    }
    if (!game) {
      game = createWordGame()
      sessions.kata.set(m.chat, game)
      return m.reply(card('🔤 Tebak Kata', [
        `Petunjuk: _${game.clue}_`, '',
        `Huruf acak: *${game.acak.toUpperCase()}* (${game.kata.length} huruf)`, '',
        'Jawab: `.tebakkata <jawaban>` · bantuan: `.tebakkata hint`',
      ].join('\n'), '🔤'))
    }
    if (sub === 'hint') {
      game.hints = Math.min(game.kata.length - 1, game.hints + 1)
      return m.reply(card('🔤 Tebak Kata', `Bantuan huruf: *${wordHint(game)}*\nPetunjuk: _${game.clue}_`, '🔤'))
    }
    if (!arg) return m.reply(card('🔤 Tebak Kata',
      `Petunjuk: _${game.clue}_\nHuruf acak: *${game.acak.toUpperCase()}*`, '🔤'))
    const r = guessWord(game, arg)
    if (r.benar) {
      sessions.kata.delete(m.chat)
      return m.reply(card('🔤 Tebak Kata', `🎉 *Benar!* Jawabannya *${game.kata}* (${game.attempts} tebakan).`, '🔤'))
    }
    return m.reply(card('🔤 Tebak Kata',
      `Belum tepat, coba lagi. Petunjuk: _${game.clue}_\nHuruf acak: *${game.acak.toUpperCase()}* · bantuan: \`.tebakkata hint\``, '🔤'))
  }

  // ----- kuis sastra -----
  if (cmd === 'kuissastra') {
    let game = getSession(sessions.kuis, m.chat)
    if (sub === 'nyerah') {
      if (!game) return m.reply(err('Kuis Sastra', 'Belum ada kuis berjalan. Mulai: `.kuissastra`'))
      sessions.kuis.delete(m.chat)
      return m.reply(card('📝 Kuis Sastra', `Jawaban yang benar: *${'ABCD'[game.answer]}. ${game.options[game.answer]}*`, '📝'))
    }
    if (!game) {
      game = createQuiz()
      sessions.kuis.set(m.chat, game)
      return m.reply(card('📝 Kuis Sastra', [
        `*${game.q}*`, '',
        ...game.options.map((o, i) => `${'ABCD'[i]}. ${o}`), '',
        'Jawab: `.kuissastra a` (a/b/c/d)',
      ].join('\n'), '📝'))
    }
    const idx = 'abcd'.indexOf(sub)
    if (idx < 0) return m.reply(usage('Kuis Sastra', '.kuissastra a', 'Jawab dengan a, b, c, atau d.'))
    sessions.kuis.delete(m.chat)
    return m.reply(card('📝 Kuis Sastra', idx === game.answer
      ? `🎉 *Benar!* Jawabannya ${'ABCD'[game.answer]}. ${game.options[game.answer]}`
      : `Kurang tepat. Jawaban yang benar: *${'ABCD'[game.answer]}. ${game.options[game.answer]}*`, '📝'))
  }

  // ----- teka-teki -----
  if (cmd === 'tekateki') {
    let game = getSession(sessions.tekateki, m.chat)
    if (sub === 'nyerah') {
      if (!game) return m.reply(err('Teka-Teki', 'Belum ada teka-teki berjalan. Mulai: `.tekateki`'))
      sessions.tekateki.delete(m.chat)
      return m.reply(card('🧩 Teka-Teki', `Jawabannya: *${game.a}*`, '🧩'))
    }
    if (!game) {
      game = createRiddle()
      sessions.tekateki.set(m.chat, game)
      return m.reply(card('🧩 Teka-Teki', [`*${game.q}*`, '', 'Jawab: `.tekateki <jawaban>`'].join('\n'), '🧩'))
    }
    if (!arg) return m.reply(card('🧩 Teka-Teki', `*${game.q}*`, '🧩'))
    game.attempts++
    const guess = arg.toLowerCase().trim()
    if (guess === game.a || guess.includes(game.a)) {
      sessions.tekateki.delete(m.chat)
      return m.reply(card('🧩 Teka-Teki', `🎉 *Benar!* Jawabannya memang *${game.a}*.`, '🧩'))
    }
    return m.reply(card('🧩 Teka-Teki', 'Belum tepat, pikir lagi... Menyerah: `.tekateki nyerah`', '🧩'))
  }

  // ----- truth / dare / bacaan lokal -----
  if (cmd === 'truth') return m.reply(card('🎭 Truth', pick(TRUTHS), '🎭'))
  if (cmd === 'dare') return m.reply(card('🎭 Dare', pick(DARES), '🎭'))
  if (cmd === 'tod') {
    const isTruth = Math.random() < 0.5
    return m.reply(card(`🎭 ${isTruth ? 'Truth' : 'Dare'}`, pick(isTruth ? TRUTHS : DARES), '🎭'))
  }
  if (cmd === 'quote') return m.reply(card('📜 Quote', `_${pick(QUOTES)}_`, '📜'))
  if (cmd === 'fakta') return m.reply(card('💡 Fakta Unik', pick(FACTS), '💡'))
  if (cmd === 'pantun') return m.reply(card('📜 Pantun', pick(PANTUN), '📜'))
  if (cmd === 'sajak') return m.reply(card('🌙 Sajak Acak', `_${randomSajak()}_`, '🌙'))
  if (cmd === 'joke' || cmd === 'lawak') return m.reply(card('😂 Joke', pick(JOKES), '😂'))
  if (cmd === 'pujian') {
    const t = targetOf(m, arg.replace(/@\d+/g, ''))
    return send(m, conn, card('💛 Pujian', `${t.label}, ${pick(PRAISES)}`, '💛'), t.jid ? [t.jid] : [])
  }
  if (cmd === 'semangat') {
    const t = targetOf(m, arg.replace(/@\d+/g, ''))
    return send(m, conn, card('🔥 Semangat', `${t.label}, ${pick(SPIRITS)}`, '🔥'), t.jid ? [t.jid] : [])
  }

  // ----- nama bayi / zodiak / shio -----
  if (cmd === 'namabayi') {
    const gender = ['laki', 'laki-laki', 'cowok', 'pria'].includes(sub) ? 'laki'
      : ['perempuan', 'cewek', 'wanita'].includes(sub) ? 'perempuan' : null
    if (!gender) return m.reply(usage('Nama Bayi', '.namabayi perempuan', 'Pilihan: `laki` / `perempuan`, boleh tambah awalan huruf: `.namabayi laki A`'))
    const initial = (args[1] || '').slice(0, 1)
    const r = babyName(gender, Math.random, initial)
    if (!r) return m.reply(err('Nama Bayi', `Belum ada nama ${gender} berawalan "${initial.toUpperCase()}" di daftar bot.`))
    return m.reply(card('👶 Nama Bayi', [
      row('Nama', r.nama), row('Untuk', gender === 'laki' ? 'Laki-laki' : 'Perempuan'),
      row('Arti', r.arti), '', '_Ketik lagi buat nama lain._',
    ].join('\n'), '👶'))
  }
  if (cmd === 'zodiak') {
    const match = arg.match(/(\d{1,2})[\/\-.](\d{1,2})/)
    const z = match && zodiac(parseInt(match[1]), parseInt(match[2]))
    if (!z) return m.reply(usage('Zodiak', '.zodiak 17/08', 'Format tanggal/bulan lahir.'))
    return m.reply(card(`${z.icon} Zodiak ${z.nama}`, [
      `_${z.ramalan}_`, '', '_Ramalan hiburan, jangan dijadikan pegangan ya._',
    ].join('\n'), z.icon))
  }
  if (cmd === 'shio') {
    const s = shio(parseInt(sub))
    if (!s) return m.reply(usage('Shio', '.shio 2005', 'Ketik tahun lahir (1900–2100).'))
    return m.reply(card(`${s.icon} Shio ${s.nama}`, [
      row('Tahun', sub), row('Sifat', s.sifat), '', '_Hiburan saja ya._',
    ].join('\n'), s.icon))
  }

  // ----- werewolf -----
  if (cmd === 'ww' || cmd === 'werewolf') {
    const dm = async (jid, text) => {
      try { await conn?.sendMessage(jid, { text }) ; return true } catch { return false }
    }
    const aliveList = (g) => g.alive.map((p, i) => `${i + 1}. ${tag(p)}`).join('\n')
    const statusCard = (g) => card('🐺 Werewolf', [
      row('Fase', { lobby: 'Menunggu pemain', malam: `Malam ke-${g.day}`, siang: `Siang ke-${g.day}`, selesai: 'Selesai' }[g.phase]),
      row('Pemain', `${g.players.length} orang`),
      ...(g.phase === 'lobby'
        ? ['', g.players.map((p, i) => `${i + 1}. ${tag(p)}`).join('\n'), '',
           `Minimal ${WW_MIN} pemain. Gabung: \`.ww gabung\` · mulai (host): \`.ww mulai\``]
        : ['', '*Masih hidup:*', aliveList(g)]),
    ].join('\n'), '🐺')
    const announceNight = async (g) => {
      const targets = `\n\nPemain hidup:\n${aliveList(g)}`
      for (const p of wwAliveByRole(g, 'werewolf'))
        await dm(p, card('🐺 Werewolf — Malam', `Pilih korban malam ini. Balas di chat pribadi ini:\n\`.ww bunuh <nomor>\`${targets}`, '🐺'))
      for (const p of wwAliveByRole(g, 'peramal'))
        await dm(p, card('🔮 Werewolf — Malam', `Cek satu pemain, werewolf atau bukan. Balas di chat pribadi ini:\n\`.ww ramal <nomor>\`${targets}`, '🔮'))
      for (const p of wwAliveByRole(g, 'dokter'))
        await dm(p, card('🩺 Werewolf — Malam', `Pilih satu pemain untuk diselamatkan malam ini. Balas di chat pribadi ini:\n\`.ww sembuh <nomor>\`${targets}`, '🩺'))
    }
    const finishIfWinner = async (g) => {
      if (!g.winner) return false
      sessions.werewolf.delete(g.chat)
      const roles = g.players.map(p => `${tag(p)} — *${g.roles[p]}*${g.alive.includes(p) ? '' : ' (gugur)'}`).join('\n')
      await send(m, conn, card('🐺 Werewolf Selesai', [
        g.winner === 'warga' ? '🎉 *Warga menang!* Semua werewolf tereliminasi.'
          : '🐺 *Werewolf menang!* Desa dikuasai werewolf.', '', '*Peran semua pemain:*', roles,
      ].join('\n'), '🐺'), g.players)
      return true
    }
    const resolveNight = async (g) => {
      const r = wwResolveNight(g)
      if (r.seerResult) {
        const seer = wwAliveByRole(g, 'peramal')[0]
          || g.players.find(p => g.roles[p] === 'peramal')
        if (seer) await dm(seer, card('🔮 Hasil Ramalan',
          `${tag(r.seerResult.target)} ${r.seerResult.isWerewolf ? 'adalah *WEREWOLF* 🐺' : 'bukan werewolf. ✅'}`, '🔮'))
      }
      await send(m, conn, card('🌅 Pagi Hari', [
        r.died ? `Semalam ${tag(r.died)} ditemukan gugur. Perannya: *${g.roles[r.died]}*.`
          : r.saved ? 'Semalam ada serangan, tapi dokter berhasil menyelamatkan korban! 🩺'
          : 'Semalam berlalu dengan tenang, tidak ada korban.', '',
        ...(g.winner ? [] : ['*Masih hidup:*', aliveList(g), '',
          'Diskusi lalu vote: `.ww vote @orang` atau `.ww vote <nomor>`']),
      ].join('\n'), '🌅'), g.alive)
      await finishIfWinner(g)
    }
    const resolveVote = async (g) => {
      const r = wwResolveVote(g)
      await send(m, conn, card('🗳️ Hasil Vote', [
        r.eliminated ? `${tag(r.eliminated)} tereliminasi. Perannya: *${r.role}*.`
          : r.tie ? 'Vote seri, tidak ada yang tereliminasi hari ini.'
          : 'Tidak ada suara masuk, tidak ada yang tereliminasi.', '',
        ...(g.winner ? [] : [`🌙 Malam ke-${g.day} dimulai. Werewolf, peramal, dan dokter: cek chat pribadi dari bot.`]),
      ].join('\n'), '🗳️'), g.players)
      if (!(await finishIfWinner(g))) await announceNight(g)
    }

    // Aksi malam lewat chat pribadi supaya peran tidak bocor di grup.
    if (!m.isGroup && ['bunuh', 'ramal', 'sembuh'].includes(sub)) {
      const g = findWerewolfByPlayer(m.sender)
      if (!g) return m.reply(err('Werewolf', 'Kamu tidak sedang ikut permainan werewolf.'))
      const target = g.alive[parseInt(args[1]) - 1]
      if (!target) return m.reply(usage('Werewolf', `.ww ${sub} 2`, `Pilih nomor pemain hidup:\n${aliveList(g)}`))
      const r = wwNightAction(g, m.sender, sub, target)
      if (!r.ok) return m.reply(err('Werewolf', {
        'bukan-malam': 'Sekarang bukan fase malam.',
        'sudah-mati': 'Kamu sudah gugur dari permainan.',
        'bukan-peranmu': 'Itu bukan aksi peranmu.',
        'target-mati': 'Target sudah gugur.',
        'sesama-werewolf': 'Tidak bisa menyerang sesama werewolf.',
      }[r.reason] || 'Aksi tidak valid.'))
      await m.reply(card('🐺 Werewolf', `Aksi tercatat: *${sub}* ${tag(target)}. Tunggu pagi ya.`, '🐺'))
      if (r.complete) {
        // Pengumuman pagi dikirim ke grup permainan (tanpa quote DM).
        const origChat = m.chat, origRaw = m.raw
        m.chat = g.chat; m.raw = undefined
        await resolveNight(g)
        m.chat = origChat; m.raw = origRaw
      }
      return
    }

    if (!m.isGroup)
      return m.reply(usage('Werewolf', '.ww buat', 'Werewolf dimainkan di grup. Aksi malam (bunuh/ramal/sembuh) lewat chat pribadi ini.'))
    let g = getSession(sessions.werewolf, m.chat)

    if (sub === 'buat' || (!sub && !g)) {
      if (g) return send(m, conn, statusCard(g), g.players)
      g = createWerewolf(m.sender, m.chat)
      sessions.werewolf.set(m.chat, g)
      return send(m, conn, card('🐺 Werewolf', [
        `${tag(m.sender)} membuka permainan werewolf!`, '',
        `Gabung pakai \`.ww gabung\` (min ${WW_MIN}, maks ${WW_MAX} pemain).`,
        'Host memulai dengan `.ww mulai`. Peran dikirim lewat chat pribadi.',
      ].join('\n'), '🐺'), [m.sender])
    }
    if (!g) return m.reply(card('🐺 Werewolf', 'Belum ada permainan. Buat baru: `.ww buat`', '🐺'))
    if (sub === 'gabung' || sub === 'join') {
      const r = wwJoin(g, m.sender)
      if (!r.ok) return m.reply(err('Werewolf', {
        'sudah-mulai': 'Permainan sudah dimulai, tunggu ronde berikutnya.',
        'sudah-gabung': 'Kamu sudah gabung.',
        'penuh': `Pemain sudah penuh (${WW_MAX}).`,
      }[r.reason]))
      return send(m, conn, statusCard(g), g.players)
    }
    if (sub === 'mulai' || sub === 'start') {
      if (g.host !== m.sender && !isAdmin)
        return m.reply(err('Werewolf', 'Hanya host permainan atau admin grup yang bisa memulai.'))
      const r = wwStart(g)
      if (!r.ok) return m.reply(err('Werewolf', r.reason === 'kurang'
        ? `Pemain kurang, minimal ${WW_MIN} orang (sekarang ${g.players.length}).` : 'Permainan sudah dimulai.'))
      const roleText = {
        werewolf: 'Kamu *WEREWOLF* 🐺. Tiap malam pilih satu korban, jangan sampai ketahuan warga!',
        peramal: 'Kamu *PERAMAL* 🔮. Tiap malam kamu bisa mengecek satu pemain.',
        dokter: 'Kamu *DOKTER* 🩺. Tiap malam kamu bisa menyelamatkan satu pemain.',
        warga: 'Kamu *WARGA* 🧑‍🌾. Diskusi di siang hari dan vote werewolf-nya!',
      }
      const failed = []
      for (const p of g.players) {
        const mates = g.roles[p] === 'werewolf'
          ? wwAliveByRole(g, 'werewolf').filter(x => x !== p) : []
        const okDm = await dm(p, card('🐺 Peranmu di Werewolf',
          roleText[g.roles[p]] + (mates.length ? `\n\nTeman werewolf-mu: ${mates.map(tag).join(', ')}` : ''), '🐺'))
        if (!okDm) failed.push(p)
      }
      await send(m, conn, card('🐺 Werewolf Dimulai', [
        `${g.players.length} pemain, ada *${r.wwCount} werewolf* di antara kalian.`,
        'Peran sudah dikirim lewat chat pribadi. 🌙 Malam pertama dimulai!',
        ...(failed.length ? ['', `⚠️ Peran gagal terkirim ke ${failed.map(tag).join(', ')} — minta mereka chat bot dulu secara pribadi.`] : []),
      ].join('\n'), '🐺'), g.players)
      await announceNight(g)
      return
    }
    if (sub === 'vote') {
      const target = m.mentionedJid?.[0] || g.alive[parseInt(args[1]) - 1]
      if (!target) return m.reply(usage('Werewolf', '.ww vote @orang', `Atau pakai nomor:\n${aliveList(g)}`))
      const r = wwVote(g, m.sender, target)
      if (!r.ok) return m.reply(err('Werewolf', {
        'bukan-siang': 'Vote hanya di siang hari, setelah pengumuman pagi.',
        'sudah-mati': 'Kamu sudah gugur, tidak bisa vote.',
        'target-mati': 'Target sudah gugur.',
        'diri-sendiri': 'Tidak bisa vote diri sendiri.',
      }[r.reason] || 'Vote tidak valid.'))
      await send(m, conn, card('🗳️ Vote Werewolf',
        `${tag(m.sender)} memilih ${tag(target)}. (${Object.keys(g.votes).length}/${g.alive.length} suara)`, '🗳️'),
        [m.sender, target])
      if (r.complete) await resolveVote(g)
      return
    }
    if (sub === 'lanjut') {
      if (g.host !== m.sender && !isAdmin)
        return m.reply(err('Werewolf', 'Hanya host atau admin grup yang bisa memaksa lanjut fase.'))
      if (g.phase === 'malam') return resolveNight(g)
      if (g.phase === 'siang') return resolveVote(g)
      return m.reply(err('Werewolf', 'Permainan belum berjalan.'))
    }
    if (sub === 'batal' || sub === 'stop') {
      if (g.host !== m.sender && !isAdmin)
        return m.reply(err('Werewolf', 'Hanya host atau admin grup yang bisa membatalkan.'))
      sessions.werewolf.delete(m.chat)
      return m.reply(card('🐺 Werewolf', 'Permainan dibatalkan.', '🐺'))
    }
    if (['bunuh', 'ramal', 'sembuh'].includes(sub))
      return m.reply(err('Werewolf', 'Aksi malam lewat chat pribadi ke bot ya, biar peranmu tidak bocor di grup.'))
    return send(m, conn, statusCard(g), g.players)
  }
}

handler.command = /^(fun|game|ganteng|cantik|imut|keren|pinter|rajin|hoki|bucin|jomblo|setia|baik|kaya|sultan|gabut|wibu|nolep|rate|jodoh|suit|dadu|koin|slot|bola8|apakah|pilih|acakangka|siapa|ttt|tictactoe|tebakangka|tebakkata|kuissastra|tekateki|truth|dare|tod|quote|fakta|pantun|sajak|joke|lawak|pujian|semangat|namabayi|zodiak|shio|ww|werewolf)$/i
handler.tags = ['fun']
handler.help = ['fun']

export default handler

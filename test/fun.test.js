import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  hashPercent, checkResult, matchPercent, suitResult, slotSpin,
  createTTT, tttMove, tttWinner, botMove, createGuessNumber, guessNumber,
  createWordGame, guessWord, wordHint, scramble, babyName, zodiac, shio,
  createWerewolf, wwJoin, wwStart, wwNightAction, wwResolveNight,
  wwVote, wwResolveVote, wwAliveByRole, mulberry32, sessions,
} from '../lib/fun.js'
import handler from '../plugins/fun/fun.js'

const rng = mulberry32(42)
const A = '628111@s.whatsapp.net', B = '628222@s.whatsapp.net'
const C = '628333@s.whatsapp.net', D = '628444@s.whatsapp.net'
const GROUP = '120363000000000000@g.us'

// Mock m + conn ala handler.js
function mock({ chat = GROUP, sender = A, isGroup = true, mentionedJid = [], participants } = {}) {
  const sent = []
  const m = {
    chat, sender, isGroup, text: '', mentionedJid, quoted: null, raw: { key: {} },
    reply: async (t) => { sent.push({ chat, text: t }); return t },
  }
  const conn = {
    sendMessage: async (jid, content) => { sent.push({ chat: jid, ...content }); return content },
  }
  const groupMetadata = participants
    ? { participants: participants.map(id => ({ id })) } : null
  const run = (command, text = '', extra = {}) =>
    handler({ ...m, ...extra }, { conn, command, text, isOwner: false, isAdmin: false, groupMetadata })
  return { m, conn, sent, run }
}
const lastText = (sent) => sent[sent.length - 1]?.text || ''

test('hashPercent deterministik 0-100, checkResult & jodoh simetris', () => {
  assert.equal(hashPercent('ganteng:628111:2026-12-30'), hashPercent('ganteng:628111:2026-12-30'))
  for (const s of ['a', 'budi', '628999', 'x'.repeat(50)]) {
    const p = hashPercent(s); assert.ok(p >= 0 && p <= 100)
  }
  const r = checkResult('ganteng', '628111:2026-12-30')
  assert.ok(r.percent >= 0 && r.percent <= 100 && r.verdict)
  assert.equal(checkResult('tidakada', 'x'), null)
  assert.equal(matchPercent('Budi', 'Sari'), matchPercent('sari', 'budi'))
})

test('suit, slot', () => {
  assert.equal(suitResult('batu', 'gunting'), 'menang')
  assert.equal(suitResult('gunting', 'batu'), 'kalah')
  assert.equal(suitResult('kertas', 'kertas'), 'seri')
  assert.equal(suitResult('salah', 'batu'), null)
  const s = slotSpin(mulberry32(7))
  assert.equal(s.reels.length, 3)
  assert.ok(['jackpot', 'pair', 'zonk'].includes(s.kind))
})

test('tictactoe: menang, giliran, kotak terisi, bot blokir & menang', () => {
  const g = createTTT(A, B); g.status = 'main'
  assert.equal(tttMove(g, B, 1).reason, 'bukan-giliran')
  assert.ok(tttMove(g, A, 1).ok)
  assert.equal(tttMove(g, B, 1).reason, 'terisi')
  assert.equal(tttMove(g, C, 2).reason, 'bukan-pemain')
  tttMove(g, B, 4); tttMove(g, A, 2); tttMove(g, B, 5)
  assert.ok(tttMove(g, A, 3).ok)
  assert.equal(g.winner, 'X'); assert.equal(g.status, 'selesai')
  assert.equal(tttWinner(['X','O','X','X','O','O','O','X','X']), 'seri')
  // Bot harus memblokir X yang mau menang di posisi 3
  assert.equal(botMove(['X','X',null,null,'O',null,null,null,null], 'O', rng), 3)
  // Bot mengambil kemenangan sendiri di posisi 6
  assert.equal(botMove(['X','X',null,'O','O',null,null,null,'X'], 'O', rng), 6)
})

test('tebak angka: petunjuk, menang, kesempatan habis', () => {
  const g = createGuessNumber(mulberry32(1))
  const wrong = g.answer === 1 ? 2 : 1
  const r = guessNumber(g, wrong)
  assert.equal(r.result, wrong < g.answer ? 'kurang' : 'lebih')
  assert.equal(guessNumber(g, 0).ok, false)
  assert.equal(guessNumber(g, g.answer).result, 'tepat')
  const g2 = createGuessNumber(mulberry32(2)); g2.maxAttempts = 1
  assert.equal(guessNumber(g2, g2.answer === 100 ? 99 : 100).result, 'habis')
})

test('tebak kata: acak bukan kata asli, hint, jawaban benar', () => {
  const g = createWordGame(mulberry32(3))
  assert.notEqual(g.acak, g.kata)
  assert.equal([...g.acak].sort().join(''), [...g.kata].sort().join(''))
  assert.equal(guessWord(g, 'salah').benar, false)
  g.hints = 1
  assert.ok(wordHint(g).startsWith(g.kata[0].toUpperCase()))
  assert.equal(guessWord(g, g.kata.toUpperCase()).benar, true)
  assert.notEqual(scramble('pantun', mulberry32(9)), 'pantun')
})

test('nama bayi, zodiak, shio', () => {
  assert.ok(babyName('laki', rng).nama)
  assert.ok(babyName('perempuan', rng, 'A').nama.startsWith('A'))
  assert.equal(babyName('laki', rng, 'Q'), null)
  assert.equal(zodiac(17, 8).nama, 'Leo')
  assert.equal(zodiac(1, 1).nama, 'Capricorn')
  assert.equal(zodiac(25, 12).nama, 'Capricorn')
  assert.equal(zodiac(32, 13), null)
  assert.equal(shio(2024).nama, 'Naga')
  assert.equal(shio(1800), null)
})

test('werewolf: lobby, peran, malam ada korban, vote, warga menang', () => {
  const g = createWerewolf(A, GROUP)
  assert.equal(wwJoin(g, A).reason, 'sudah-gabung')
  ;[B, C, D].forEach(p => assert.ok(wwJoin(g, p).ok))
  assert.ok(wwStart(g, mulberry32(5)).ok)
  assert.equal(g.phase, 'malam')
  assert.equal(wwAliveByRole(g, 'werewolf').length, 1)
  assert.equal(wwAliveByRole(g, 'peramal').length, 1)
  const ww = wwAliveByRole(g, 'werewolf')[0]
  const seer = wwAliveByRole(g, 'peramal')[0]
  const victim = g.alive.find(p => p !== ww && p !== seer)
  assert.equal(wwNightAction(g, victim, 'bunuh', seer).reason, 'bukan-peranmu')
  assert.ok(wwNightAction(g, ww, 'bunuh', victim).ok)
  const r1 = wwNightAction(g, seer, 'ramal', ww)
  assert.ok(r1.ok && r1.complete) // 4 pemain: tanpa dokter
  const night = wwResolveNight(g)
  assert.equal(night.died, victim)
  assert.equal(night.seerResult.isWerewolf, true)
  assert.equal(g.phase, 'siang')
  assert.equal(wwVote(g, victim, ww).reason, 'sudah-mati')
  assert.equal(wwVote(g, seer, seer).reason, 'diri-sendiri')
  for (const p of g.alive.filter(p => p !== ww)) wwVote(g, p, ww)
  const last = wwVote(g, ww, seer)
  assert.ok(last.complete)
  const vote = wwResolveVote(g)
  assert.equal(vote.eliminated, ww)
  assert.equal(vote.winner, 'warga')
  assert.equal(g.phase, 'selesai')
})

test('werewolf: dokter menyelamatkan korban, seri vote tidak eliminasi', () => {
  const E = '628555@s.whatsapp.net'
  const g = createWerewolf(A, GROUP)
  ;[B, C, D, E].forEach(p => wwJoin(g, p))
  wwStart(g, mulberry32(11))
  const ww = wwAliveByRole(g, 'werewolf')[0]
  const doc = wwAliveByRole(g, 'dokter')[0]
  const seer = wwAliveByRole(g, 'peramal')[0]
  assert.ok(doc && seer)
  const victim = g.alive.find(p => ![ww, doc, seer].includes(p))
  wwNightAction(g, ww, 'bunuh', victim)
  wwNightAction(g, seer, 'ramal', victim)
  const r = wwNightAction(g, doc, 'sembuh', victim)
  assert.ok(r.complete)
  const night = wwResolveNight(g)
  assert.equal(night.died, null); assert.equal(night.saved, true)
  assert.equal(g.alive.length, 5)
  // Vote seri 2-2-1
  const [p1, p2, p3, p4, p5] = g.alive
  wwVote(g, p1, p2); wwVote(g, p3, p2); wwVote(g, p2, p1); wwVote(g, p4, p1); wwVote(g, p5, p3)
  const vote = wwResolveVote(g)
  assert.equal(vote.tie, true); assert.equal(vote.eliminated, null)
  assert.equal(g.phase, 'malam'); assert.equal(g.day, 2)
})

test('plugin: regex command, menu, cek mention, suit tidak valid', async () => {
  for (const c of ['fun', 'ganteng', 'jodoh', 'suit', 'ttt', 'tebakangka', 'tebakkata',
    'kuissastra', 'tekateki', 'truth', 'dare', 'quote', 'fakta', 'pantun', 'sajak',
    'namabayi', 'zodiak', 'shio', 'ww', 'werewolf', 'siapa', 'slot', 'bola8'])
    assert.ok(handler.command.test(c), c)
  for (const c of ['menu', 'kick', 'daftar', 'premium', 'materi'])
    assert.ok(!handler.command.test(c), c)

  const { sent, run } = mock()
  await run('fun'); assert.match(lastText(sent), /Fun & Game/)
  await run('ganteng', '', { mentionedJid: [B] })
  assert.match(lastText(sent), /@628222/); assert.match(lastText(sent), /%/)
  assert.deepEqual(sent[sent.length - 1].mentions, [B])
  await run('suit', 'salah'); assert.match(lastText(sent), /Cara pakai/)
  await run('suit', 'batu'); assert.match(lastText(sent), /Suit/)
  await run('jodoh', 'Budi dan Sari'); assert.match(lastText(sent), /Kecocokan/)
  await run('quote'); assert.ok(lastText(sent).length > 20)
  await run('namabayi', 'perempuan A'); assert.match(lastText(sent), /Nama Bayi/)
  await run('zodiak', '17/08'); assert.match(lastText(sent), /Leo/)
  await run('siapa', 'paling rajin?')
  assert.match(lastText(sent), /Daftar member/) // tanpa groupMetadata
})

test('plugin: siapa pilih member, ttt lawan bot jalan', async () => {
  sessions.ttt.clear()
  const { sent, run } = mock({ participants: [A, B, C] })
  await run('siapa', 'paling rajin?')
  assert.match(lastText(sent), /@628(111|222|333)/)
  await run('ttt', 'bot'); assert.match(lastText(sent), /Tic-Tac-Toe/)
  await run('ttt', '5')
  const game = sessions.ttt.get(GROUP)
  assert.equal(game.board[4], 'X')
  assert.equal(game.board.filter(v => v === 'O').length, 1) // bot sudah jalan
  await run('ttt', 'nyerah'); assert.match(lastText(sent), /menyerah/)
  assert.equal(sessions.ttt.get(GROUP), undefined)
})

test('plugin: tebak angka & kata sesi per chat', async () => {
  sessions.angka.clear(); sessions.kata.clear()
  const { sent, run } = mock()
  await run('tebakangka'); assert.match(lastText(sent), /1–100/)
  const answer = sessions.angka.get(GROUP).answer
  await run('tebakangka', String(answer)); assert.match(lastText(sent), /Tepat/)
  await run('tebakkata'); assert.match(lastText(sent), /Petunjuk/)
  const kata = sessions.kata.get(GROUP).kata
  await run('tebakkata', 'hint'); assert.match(lastText(sent), /Bantuan huruf/)
  await run('tebakkata', kata); assert.match(lastText(sent), /Benar/)
})

test('plugin: werewolf lobby grup + peran via DM + aksi malam DM', async () => {
  sessions.werewolf.clear()
  const host = mock({ sender: A })
  await host.run('ww', 'buat'); assert.match(lastText(host.sent), /membuka permainan/)
  for (const p of [B, C, D]) await mock({ sender: p }).run('ww', 'gabung')
  // Bukan host tidak bisa mulai
  const notHost = mock({ sender: B })
  await notHost.run('ww', 'mulai'); assert.match(lastText(notHost.sent), /Hanya host/)
  await host.run('ww', 'mulai')
  const g = sessions.werewolf.get(GROUP)
  assert.equal(g.phase, 'malam')
  // Peran terkirim ke DM tiap pemain
  const roleDms = host.sent.filter(s => s.chat.endsWith('@s.whatsapp.net') && /Peranmu/.test(s.text))
  assert.equal(roleDms.length, 4)
  // Aksi malam di grup ditolak (biar tidak bocor)
  const inGroup = mock({ sender: wwAliveByRole(g, 'werewolf')[0] })
  await inGroup.run('ww', 'bunuh 1'); assert.match(lastText(inGroup.sent), /chat pribadi/)
  // Werewolf + peramal aksi via DM -> pagi terumumkan ke grup
  const ww = wwAliveByRole(g, 'werewolf')[0]
  const seer = wwAliveByRole(g, 'peramal')[0]
  const victimIdx = g.alive.findIndex(p => p !== ww && p !== seer) + 1
  const wwDm = mock({ chat: ww, sender: ww, isGroup: false })
  await wwDm.run('ww', `bunuh ${victimIdx}`)
  assert.match(lastText(wwDm.sent), /Aksi tercatat/)
  const seerDm = mock({ chat: seer, sender: seer, isGroup: false })
  await seerDm.run('ww', `ramal ${g.alive.indexOf(ww) + 1}`)
  assert.ok(seerDm.sent.some(s => s.chat === GROUP && /Pagi Hari/.test(s.text)))
  assert.equal(g.phase, 'siang')
  sessions.werewolf.clear()
})

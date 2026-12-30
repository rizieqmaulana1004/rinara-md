// Test RPG/economy/store/anonymous: logic lib + plugin mock.
// Semua pakai db inject + now/rng deterministik, database.json asli
// tidak pernah disentuh.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  ensureRpg, getUser, claimDaily, doWork, doGather, doAdventure, healUser,
  buyItem, sellItem, transferCoins, leaderboard, questState, claimQuests,
  checkMenfess, recordMenfess, blockAnon, unblockAnon, setAnonOptOut,
  listStore, addStore, delStore, gainXp, titleFor,
} from '../lib/rpg.js'
import rpgPlugin from '../plugins/rpg/rpg.js'

const A = '6281111111111@s.whatsapp.net'
const B = '6282222222222@s.whatsapp.net'
const T0 = Date.parse('2026-12-30T03:00:00Z') // 10.00 WIB
const rng = v => () => v

test('ensureRpg tidak menyentuh field db lain', () => {
  const db = { premium: { 6281: 999 }, groups: { '1@g.us': { welcome: true } } }
  const u = getUser(db, A, { now: T0, name: 'Rina *Test*' })
  assert.equal(u.coins, 100); assert.equal(u.level, 1); assert.equal(u.hp, 100)
  assert.equal(u.name, 'Rina Test') // penanda format WA dibuang
  assert.deepEqual(db.premium, { 6281: 999 })
  assert.deepEqual(db.groups, { '1@g.us': { welcome: true } })
  ensureRpg(db); assert.equal(getUser(db, A, { now: T0 }).coins, 100)
})

test('daily: sekali per hari WIB + streak berurutan', () => {
  const db = {}
  const r1 = claimDaily(db, A, { now: T0 })
  assert.equal(r1.ok, true); assert.equal(r1.coins, 120); assert.equal(r1.streak, 1)
  assert.equal(claimDaily(db, A, { now: T0 + 3600000 }).ok, false)
  const r2 = claimDaily(db, A, { now: T0 + 86400000 })
  assert.equal(r2.streak, 2); assert.equal(r2.coins, 140)
  const r3 = claimDaily(db, A, { now: T0 + 3 * 86400000 }) // bolong sehari
  assert.equal(r3.streak, 1)
})

test('kerja + cooldown + quest kerja/kumpul/adv + klaim sekali', () => {
  const db = {}
  const w = doWork(db, A, { now: T0, rng: rng(0) })
  assert.equal(w.ok, true); assert.equal(w.coins, 50)
  assert.equal(doWork(db, A, { now: T0 + 60000, rng: rng(0) }).reason, 'cooldown')
  assert.equal(doGather(db, A, 'mancing', { now: T0, rng: rng(0) }).ok, true)
  assert.equal(doGather(db, A, 'berburu', { now: T0, rng: rng(0) }).ok, true)
  const adv = doAdventure(db, A, { now: T0, rng: rng(0) })
  assert.equal(adv.ok, true); assert.ok(adv.user.hp >= 1)
  const rows = questState(db, A, { now: T0 }).rows
  assert.deepEqual(rows.map(r => r.done), [true, true, true])
  const claim = claimQuests(db, A, { now: T0 })
  assert.equal(claim.ok, true); assert.equal(claim.coins, 60 + 80 + 150)
  assert.equal(claimQuests(db, A, { now: T0 }).ok, false) // tidak dobel
})

test('gather: loot masuk tas, umpan terpakai, HP rendah ditolak', () => {
  const db = {}
  buyItem(db, A, 'umpan', 1, { now: T0 })
  const r = doGather(db, A, 'mancing', { now: T0, rng: rng(0) })
  assert.equal(r.ok, true)
  assert.equal(r.user.inventory.umpan, undefined)
  assert.ok(r.user.inventory.ikan >= 2)
  const u = getUser(db, B, { now: T0 }); u.hp = 10
  assert.equal(doGather(db, B, 'berburu', { now: T0, rng: rng(0) }).reason, 'hp')
  assert.equal(doAdventure(db, B, { now: T0, rng: rng(0) }).reason, 'hp')
})

test('toko: beli/jual, koin & stok kurang ditolak, jual all', () => {
  const db = {}
  assert.equal(buyItem(db, A, 'ikan', 1, { now: T0 }).ok, false) // loot tidak dijual
  assert.equal(buyItem(db, A, 'pedang', 1, { now: T0 }).reason, 'coins')
  const b = buyItem(db, A, 'potion', 1, { now: T0 })
  assert.equal(b.ok, true); assert.equal(b.user.coins, 20)
  assert.equal(sellItem(db, A, 'potion', 2, { now: T0 }).reason, 'stock')
  const s = sellItem(db, A, 'Potion', 'all', { now: T0 })
  assert.equal(s.ok, true); assert.equal(s.total, 30); assert.equal(s.user.coins, 50)
  assert.equal(buyItem(db, A, 'ngawur', 1, { now: T0 }).ok, false)
})

test('heal: potion dulu, tanpa item berobat per HP, HP penuh ditolak', () => {
  const db = {}
  const u = getUser(db, A, { now: T0 }); u.hp = 40
  buyItem(db, A, 'potion', 1, { now: T0 })
  const r = healUser(db, A, '', { now: T0 })
  assert.equal(r.used, 'potion'); assert.equal(r.healed, 60); assert.equal(u.hp, 100)
  assert.equal(healUser(db, A, '', { now: T0 }).reason, 'full')
  u.hp = 90
  const r2 = healUser(db, A, '', { now: T0 })
  assert.equal(r2.cost, 10); assert.equal(u.hp, 100)
})

test('transfer koin game: validasi + saldo pindah persis', () => {
  const db = {}
  assert.equal(transferCoins(db, A, A, 50, { now: T0 }).reason, 'self')
  assert.equal(transferCoins(db, A, B, 5, { now: T0 }).reason, 'amount')
  assert.equal(transferCoins(db, A, B, 9999, { now: T0 }).reason, 'coins')
  assert.equal(transferCoins(db, A, '123', 50, { now: T0 }).reason, 'target')
  const r = transferCoins(db, A, '082222222222', 40, { now: T0 }) // 08 -> 628
  assert.equal(r.ok, true); assert.equal(r.to, '6282222222222')
  assert.equal(getUser(db, A, { now: T0 }).coins, 60)
  assert.equal(getUser(db, B, { now: T0 }).coins, 140)
})

test('level/XP + leaderboard urut & nomor termask', () => {
  const db = {}
  const u = getUser(db, A, { now: T0, name: 'Rina' })
  assert.equal(gainXp(u, 350), 2); assert.equal(u.level, 3); assert.equal(u.maxHp, 120)
  assert.equal(titleFor(3), 'Pengembara')
  getUser(db, B, { now: T0 }).coins = 99999
  const rows = leaderboard(db)
  assert.equal(rows[0].name, 'Rina') // level menang atas koin
  assert.match(rows[1].masked, /^6282\*\*\*2222$/)
})

test('menfess: validasi, link, rate limit, blokir, opt-out', () => {
  const db = {}
  assert.equal(checkMenfess(db, A, '123', 'halo', { now: T0 }).reason, 'target')
  assert.equal(checkMenfess(db, A, A, 'halo', { now: T0 }).reason, 'self')
  assert.equal(checkMenfess(db, A, B, 'cek https://x.example', { now: T0 }).reason, 'link')
  assert.equal(checkMenfess(db, A, B, 'x'.repeat(501), { now: T0 }).reason, 'long')
  assert.equal(checkMenfess(db, A, B, 'halo', { now: T0 }).ok, true)
  recordMenfess(db, A, B, { now: T0 })
  assert.equal(checkMenfess(db, A, B, 'lagi', { now: T0 + 1000 }).reason, 'cooldown')
  // blokir pengirim terakhir tanpa menyebut nomor
  assert.equal(blockAnon(db, B, '', { now: T0 }).ok, true)
  assert.equal(checkMenfess(db, A, B, 'halo', { now: T0 + 120000 }).reason, 'blocked')
  assert.equal(unblockAnon(db, B, '6281111111111', { now: T0 }).removed, 1)
  setAnonOptOut(db, B, true, { now: T0 })
  assert.equal(checkMenfess(db, A, B, 'halo', { now: T0 + 120000 }).reason, 'optout')
  setAnonOptOut(db, B, false, { now: T0 })
  assert.equal(checkMenfess(db, A, B, 'halo', { now: T0 + 120000 }).ok, true)
  // batas per jam
  for (let i = 0; i < 5; i++) recordMenfess(db, A, B, { now: T0 + (i + 2) * 120000 })
  assert.equal(checkMenfess(db, A, B, 'halo', { now: T0 + 14 * 120000 }).reason, 'rate')
  // isi pesan tidak disimpan di mana pun
  assert.equal(JSON.stringify(db).includes('halo'), false)
})

test('store: tambah/list/hapus, duplikat & link ditolak', () => {
  const db = { premium: { 6281: 1 } }
  assert.equal(addStore(db, { name: 'Premium 30 Hari', price: 'Rp10rb', desc: 'Aktivasi manual', by: A }, { now: T0 }).ok, true)
  assert.equal(addStore(db, { name: 'premium 30 hari', price: 'x' }, { now: T0 }).reason, 'dup')
  assert.equal(addStore(db, { name: 'Promo', price: 'x', desc: 'https://x.example' }, { now: T0 }).reason, 'link')
  assert.equal(listStore(db).length, 1)
  assert.equal(delStore(db, 'Premium 30 Hari', { now: T0 }).ok, true)
  assert.equal(delStore(db, 'Premium 30 Hari', { now: T0 }).ok, false)
  assert.deepEqual(db.premium, { 6281: 1 })
})

// ---- plugin mock -------------------------------------------------------
function mockM(over = {}) {
  const sent = []
  const m = {
    sender: A, chat: A, isGroup: false, mentionedJid: [], quoted: null,
    raw: { pushName: 'Rina' }, reply: async t => sent.push(t), ...over,
  }
  return { m, sent }
}
const mockConn = (sentTo = []) => ({
  user: { id: '6289999999999@s.whatsapp.net' },
  sendMessage: async (chat, msg) => sentTo.push({ chat, msg }),
})

test('plugin: profil/bal/daily/toko/beli/inv/top/quest', async () => {
  const db = {}; const { m, sent } = mockM()
  const run = (command, text = '') => rpgPlugin(m, { conn: mockConn(), command, text, db, now: T0, rng: rng(0) })
  await run('rpg'); assert.match(sent.at(-1), /Profil RPG/); assert.match(sent.at(-1), /Rina/)
  await run('rpg', 'help'); assert.match(sent.at(-1), /\.menfess/)
  await run('bal'); assert.match(sent.at(-1), /100/)
  await run('daily'); assert.match(sent.at(-1), /Daily Diambil/)
  await run('daily'); assert.match(sent.at(-1), /sudah diambil/)
  await run('toko'); assert.match(sent.at(-1), /potion/)
  await run('beli', 'umpan 2'); assert.match(sent.at(-1), /Berhasil Dibeli/)
  await run('inv'); assert.match(sent.at(-1), /Umpan/)
  await run('kerja'); assert.match(sent.at(-1), /Kerja Selesai/)
  await run('quest'); assert.match(sent.at(-1), /Quest Harian/)
  await run('quest', 'klaim'); assert.match(sent.at(-1), /Quest Diklaim/)
  await run('toprpg'); assert.match(sent.at(-1), /Rina/)
  assert.equal(rpgPlugin.command.test('menfess'), true)
  assert.equal(rpgPlugin.command.test('menu'), false)
})

test('plugin: tf mention + heal + adv', async () => {
  const db = {}; const { m, sent } = mockM({ mentionedJid: [B] })
  const run = (command, text = '') => rpgPlugin(m, { conn: mockConn(), command, text, db, now: T0, rng: rng(0) })
  await run('tf', '40'); assert.match(sent.at(-1), /Transfer Terkirim/)
  assert.equal(getUser(db, B, { now: T0 }).coins, 140)
  await run('tf', '99999'); assert.match(sent.at(-1), /Koin kurang/)
  await run('adv'); assert.match(sent.at(-1), /Petualangan/)
  await run('heal'); assert.match(sent.at(-1), /HP Pulih/)
})

test('plugin: menfess terkirim tanpa nama pengirim, grup ditolak, blokir jalan', async () => {
  const db = {}; const sentTo = []
  const { m, sent } = mockM()
  await rpgPlugin(m, { conn: mockConn(sentTo), command: 'menfess', text: '6282222222222|halo, semangat ya', db, now: T0 })
  assert.equal(sentTo.length, 1)
  assert.equal(sentTo[0].chat, B)
  assert.match(sentTo[0].msg.text, /halo, semangat ya/)
  assert.equal(sentTo[0].msg.text.includes('6281111111111'), false)
  assert.equal(sentTo[0].msg.text.includes('Rina'), false)
  assert.match(sent.at(-1), /Menfess Terkirim/)
  // cooldown
  await rpgPlugin(m, { conn: mockConn(sentTo), command: 'menfess', text: '6282222222222|lagi', db, now: T0 + 1000 })
  assert.equal(sentTo.length, 1); assert.match(sent.at(-1), /Tunggu/)
  // grup ditolak
  const g = mockM({ isGroup: true, chat: '1@g.us' })
  await rpgPlugin(g.m, { conn: mockConn(sentTo), command: 'menfess', text: '6282222222222|halo', db, now: T0 + 120000 })
  assert.match(g.sent.at(-1), /chat pribadi/); assert.equal(sentTo.length, 1)
  // penerima blokir pengirim terakhir, lalu anonstop
  const b = mockM({ sender: B, chat: B })
  await rpgPlugin(b.m, { conn: mockConn(), command: 'anonblock', text: '', db, now: T0 })
  assert.match(b.sent.at(-1), /Diblokir/)
  await rpgPlugin(m, { conn: mockConn(sentTo), command: 'menfess', text: '6282222222222|halo', db, now: T0 + 180000 })
  assert.match(sent.at(-1), /diblokir/); assert.equal(sentTo.length, 1)
})

test('plugin: store member cuma lihat, owner kelola', async () => {
  const db = {}; const { m, sent } = mockM()
  await rpgPlugin(m, { conn: mockConn(), command: 'addstore', text: 'Premium|Rp10rb|Manual', db, now: T0, isOwner: false })
  assert.match(sent.at(-1), /khusus owner\/admin/)
  await rpgPlugin(m, { conn: mockConn(), command: 'addstore', text: 'Premium|Rp10rb|Manual', db, now: T0, isOwner: true })
  assert.match(sent.at(-1), /Store Ditambah/)
  await rpgPlugin(m, { conn: mockConn(), command: 'store', text: '', db, now: T0 })
  assert.match(sent.at(-1), /Premium/); assert.match(sent.at(-1), /tidak memproses pembayaran/)
  await rpgPlugin(m, { conn: mockConn(), command: 'delstore', text: '1', db, now: T0, isAdmin: true })
  assert.match(sent.at(-1), /Store Dihapus/)
})

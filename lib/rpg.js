// RPG/economy/store/anonymous lokal Rinara-MD (referensi PREM18,
// ditulis bersih). Semua data di database.json di bawah db.rpg saja:
// field lain (premium, groups, usage, ...) tidak pernah disentuh.
// Koin murni mata uang game: tanpa uang asli, tanpa judi (tidak ada
// taruhan), tanpa API luar/dependency.
//
// Pola persist sama kayak lib/premium: loadDb/saveDb. Buat test,
// inject { db } (dan { now, rng } buat deterministik) — kalau db
// di-inject, fungsi TIDAK menulis file kecuali opts.save === true.
import { loadDb, saveDb, numberOf } from './premium.js'

export const START_COINS = 100
export const COOLDOWNS = {
  kerja: 30 * 60000, berburu: 15 * 60000, mancing: 10 * 60000,
  nambang: 20 * 60000, petualangan: 2 * 3600000,
}
export const MENFESS = { maxLen: 500, cooldown: 60000, perHour: 5, perDay: 20 }
export const STORE_MAX = 30

// buy 0 = tidak dijual di toko, sell 0 = tidak bisa dijual balik.
export const ITEMS = {
  potion:  { name: 'Potion',       icon: '🧪', buy: 80,   sell: 30,  desc: 'Pulihkan 60 HP (.heal)' },
  elixir:  { name: 'Elixir',       icon: '✨', buy: 300,  sell: 120, desc: 'Pulihkan HP penuh (.heal elixir)' },
  roti:    { name: 'Roti Bekal',   icon: '🍞', buy: 25,   sell: 8,   desc: 'Pulihkan 20 HP (.heal roti)' },
  umpan:   { name: 'Umpan',        icon: '🪱', buy: 15,   sell: 5,   desc: 'Otomatis dipakai .mancing, hasil ikan +1–2' },
  pedang:  { name: 'Pedang Kayu',  icon: '🗡️', buy: 500,  sell: 200, desc: 'Perlengkapan: hasil .berburu lebih baik' },
  pancing: { name: 'Pancing Bambu', icon: '🎣', buy: 400, sell: 160, desc: 'Perlengkapan: hasil .mancing lebih baik' },
  beliung: { name: 'Beliung Besi', icon: '⛏️', buy: 450,  sell: 180, desc: 'Perlengkapan: hasil .nambang lebih baik' },
  ikan:    { name: 'Ikan',         icon: '🐟', buy: 0,    sell: 18,  desc: 'Hasil mancing' },
  daging:  { name: 'Daging Buruan', icon: '🍖', buy: 0,   sell: 35,  desc: 'Hasil berburu' },
  kulit:   { name: 'Kulit Hewan',  icon: '🦌', buy: 0,    sell: 45,  desc: 'Hasil berburu' },
  herbal:  { name: 'Herbal Liar',  icon: '🌿', buy: 0,    sell: 28,  desc: 'Hasil berburu/petualangan' },
  kayu:    { name: 'Kayu',         icon: '🪵', buy: 0,    sell: 12,  desc: 'Hasil nambang/petualangan' },
  besi:    { name: 'Bijih Besi',   icon: '🪨', buy: 0,    sell: 40,  desc: 'Hasil nambang' },
  emas:    { name: 'Bijih Emas',   icon: '🟡', buy: 0,    sell: 150, desc: 'Hasil nambang langka' },
  permata: { name: 'Permata',      icon: '💎', buy: 0,    sell: 400, desc: 'Hasil nambang/petualangan sangat langka' },
}
export const QUESTS = [
  { id: 'kerja',  name: 'Kerja 1 kali',              target: 1, coins: 60,  xp: 10 },
  { id: 'kumpul', name: 'Berburu/mancing/nambang 2 kali', target: 2, coins: 80, xp: 15 },
  { id: 'adv',    name: 'Petualangan 1 kali',        target: 1, coins: 150, xp: 30 },
]
const JOBS = ['menulis naskah pesanan', 'menyunting bab novel', 'jadi juri lomba puisi',
  'mengajar kelas menulis', 'menerjemahkan cerpen', 'merapikan arsip perpustakaan',
  'menjaga stan bazar buku', 'membantu riset tokoh novel']
const ADV_EVENTS = [
  'menjelajahi reruntuhan perpustakaan kuno', 'mengawal rombongan penulis ke kota sebelah',
  'memetakan hutan di belakang desa', 'menolong kurir yang tersesat di rawa',
  'mengikuti jejak hewan langka sampai ke gua', 'berlayar ke pulau kecil mencari herbal',
]
const TITLES = [[1, 'Pemula'], [3, 'Pengembara'], [5, 'Pemburu'], [8, 'Penjelajah'],
  [12, 'Ksatria Kata'], [16, 'Legenda AKSPEN'], [25, 'Sang Pencerita']]

// ---- util ------------------------------------------------------------
const int = (v, d = 0) => Number.isFinite(+v) ? Math.trunc(+v) : d
export const fmtCoins = n => int(n).toLocaleString('id-ID')
export const maskNum = n => {
  const s = numberOf(n)
  return s.length > 7 ? s.slice(0, 4) + '***' + s.slice(-4) : '***'
}
// 08xx -> 628xx, buang +/spasi/tanda baca (sama kayak handler).
export function normalizeNum(value) {
  let n = String(value || '').split('@')[0].split(':')[0].replace(/\D/g, '')
  if (n.startsWith('0')) n = '62' + n.slice(1)
  return n
}
export const isValidNum = n => /^\d{10,15}$/.test(normalizeNum(n))
// Buang penanda format WA dari teks user biar tidak menyuntik format.
export const cleanText = (s, max = 60) =>
  String(s || '').replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim().slice(0, max)
export const todayWib = (now = Date.now()) =>
  new Date(now).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
export function fmtWait(ms) {
  const s = Math.ceil(ms / 1000)
  if (s < 60) return `${s} detik`
  const m = Math.ceil(s / 60)
  if (m < 60) return `${m} menit`
  const h = Math.floor(m / 60)
  return m % 60 ? `${h} jam ${m % 60} menit` : `${h} jam`
}
const randInt = (rng, min, max) => min + Math.floor(rng() * (max - min + 1))
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length]
const fail = (reason, message, extra = {}) => ({ ok: false, reason, message, ...extra })

function ctx(db, opts = {}) {
  const injected = !!db
  return {
    db: db || loadDb(),
    now: opts.now ?? Date.now(),
    rng: opts.rng || Math.random,
    name: opts.name,
    // db inject (test) tidak menulis file kecuali diminta eksplisit.
    persist: opts.save === true || (!injected && opts.save !== false),
  }
}
const commit = c => { if (c.persist) saveDb(c.db) }

// ---- struktur data ---------------------------------------------------
// Hanya db.rpg yang dibuat/diubah; field lain dibiarkan persis.
export function ensureRpg(db) {
  db.rpg = db.rpg && typeof db.rpg === 'object' ? db.rpg : {}
  const r = db.rpg
  r.users = r.users && typeof r.users === 'object' ? r.users : {}
  r.store = Array.isArray(r.store) ? r.store : []
  r.storeSeq = int(r.storeSeq, r.store.length)
  r.anon = r.anon && typeof r.anon === 'object' ? r.anon : {}
  r.anon.blocks = r.anon.blocks || {}
  r.anon.optOut = r.anon.optOut || {}
  r.anon.lastFrom = r.anon.lastFrom || {}
  r.anon.rate = r.anon.rate || {}
  return r
}

function freshUser(now) {
  return {
    name: '', level: 1, xp: 0, hp: 100, maxHp: 100, coins: START_COINS,
    inventory: {}, cooldowns: {}, daily: { lastDay: '', streak: 0 },
    quest: { day: '', counts: {}, claimed: [] },
    stats: { kerja: 0, berburu: 0, mancing: 0, nambang: 0, petualangan: 0 },
    createdAt: now, lastActive: now,
  }
}
// Ambil user (buat kalau belum ada) + rapikan data lama/rusak.
export function getUser(db, jid, opts = {}) {
  const r = ensureRpg(db)
  const num = numberOf(jid)
  const now = opts.now ?? Date.now()
  // Mutasi di tempat: referensi user yang sudah dipegang pemanggil
  // tidak boleh basi gara-gara objeknya diganti.
  const u = r.users[num] && typeof r.users[num] === 'object' ? r.users[num] : (r.users[num] = {})
  for (const [k, v] of Object.entries(freshUser(now))) if (u[k] === undefined) u[k] = v
  u.level = Math.max(1, int(u.level, 1)); u.xp = Math.max(0, int(u.xp))
  u.maxHp = Math.max(50, int(u.maxHp, 100))
  u.hp = Math.min(u.maxHp, Math.max(0, int(u.hp, u.maxHp)))
  u.coins = Math.max(0, int(u.coins))
  u.inventory = u.inventory && typeof u.inventory === 'object' ? u.inventory : {}
  for (const k of Object.keys(u.inventory)) {
    u.inventory[k] = Math.max(0, int(u.inventory[k]))
    if (!u.inventory[k] || !ITEMS[k]) delete u.inventory[k]
  }
  u.cooldowns = u.cooldowns && typeof u.cooldowns === 'object' ? u.cooldowns : {}
  u.stats = u.stats && typeof u.stats === 'object' ? u.stats : {}
  for (const k of Object.keys(freshUser(now).stats)) u.stats[k] = Math.max(0, int(u.stats[k]))
  u.daily = u.daily && typeof u.daily === 'object' ? u.daily : {}
  u.daily.lastDay = u.daily.lastDay || ''; u.daily.streak = Math.max(0, int(u.daily.streak))
  u.quest = u.quest && typeof u.quest === 'object' ? u.quest : {}
  u.quest.day = u.quest.day || ''
  u.quest.counts = u.quest.counts && typeof u.quest.counts === 'object' ? u.quest.counts : {}
  u.quest.claimed = Array.isArray(u.quest.claimed) ? u.quest.claimed : []
  if (opts.name) u.name = cleanText(opts.name, 40) || u.name
  u.lastActive = now
  return u
}
export const peekUser = (db, jid) => ensureRpg(db).users[numberOf(jid)] || null

export const xpNeed = level => level * 100
export const titleFor = level =>
  [...TITLES].reverse().find(([min]) => level >= min)?.[1] || 'Pemula'
export function gainXp(user, amount) {
  user.xp += Math.max(0, int(amount))
  let gained = 0
  while (user.xp >= xpNeed(user.level)) {
    user.xp -= xpNeed(user.level); user.level += 1; gained += 1
    user.maxHp += 10; user.hp = Math.min(user.maxHp, user.hp + 30)
  }
  return gained
}
const addItem = (u, id, qty) => { u.inventory[id] = (u.inventory[id] || 0) + qty }
export const inventoryValue = u =>
  Object.entries(u.inventory).reduce((s, [id, q]) => s + (ITEMS[id]?.sell || 0) * q, 0)

function questToday(u, now) {
  const day = todayWib(now)
  if (u.quest.day !== day) u.quest = { day, counts: {}, claimed: [] }
  return u.quest
}
const bumpQuest = (u, now, key) => {
  const q = questToday(u, now)
  q.counts[key] = (q.counts[key] || 0) + 1
}
export function questState(db, jid, opts = {}) {
  const c = ctx(db, opts); const u = getUser(c.db, jid, c)
  const q = questToday(u, c.now)
  const rows = QUESTS.map(def => ({
    ...def, progress: Math.min(q.counts[def.id] || 0, def.target),
    done: (q.counts[def.id] || 0) >= def.target, claimed: q.claimed.includes(def.id),
  }))
  commit(c)
  return { ok: true, user: u, rows }
}
export function claimQuests(db, jid, opts = {}) {
  const c = ctx(db, opts); const u = getUser(c.db, jid, c)
  const q = questToday(u, c.now)
  const ready = QUESTS.filter(d => (q.counts[d.id] || 0) >= d.target && !q.claimed.includes(d.id))
  if (!ready.length) { commit(c); return fail('none', 'Belum ada quest selesai yang bisa diklaim. Cek `.quest`.') }
  const coins = ready.reduce((s, d) => s + d.coins, 0)
  const xp = ready.reduce((s, d) => s + d.xp, 0)
  ready.forEach(d => q.claimed.push(d.id))
  u.coins += coins
  const levels = gainXp(u, xp)
  commit(c)
  return { ok: true, user: u, claimed: ready, coins, xp, levels }
}

// ---- aksi harian / gathering -----------------------------------------
const dayDiff = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000)
export function claimDaily(db, jid, opts = {}) {
  const c = ctx(db, opts); const u = getUser(c.db, jid, c)
  const day = todayWib(c.now)
  if (u.daily.lastDay === day) { commit(c); return fail('claimed', 'Daily hari ini sudah diambil. Balik lagi besok ya.') }
  u.daily.streak = u.daily.lastDay && dayDiff(u.daily.lastDay, day) === 1 ? u.daily.streak + 1 : 1
  u.daily.lastDay = day
  const coins = 120 + Math.min(u.daily.streak - 1, 6) * 20
  const xp = 20
  u.coins += coins
  const levels = gainXp(u, xp)
  commit(c)
  return { ok: true, user: u, coins, xp, streak: u.daily.streak, levels }
}

function cooldownLeft(u, key, now) {
  return Math.max(0, (u.cooldowns[key] || 0) + COOLDOWNS[key] - now)
}
function actionGate(u, key, now, minHp) {
  const left = cooldownLeft(u, key, now)
  if (left) return fail('cooldown', `Masih capek, tunggu ${fmtWait(left)} lagi ya.`, { waitMs: left })
  if (u.hp <= minHp) return fail('hp', `HP kamu ${u.hp}, terlalu rendah. Pulihkan dulu pakai \`.heal\`.`)
  return null
}

export function doWork(db, jid, opts = {}) {
  const c = ctx(db, opts); const u = getUser(c.db, jid, c)
  const gate = actionGate(u, 'kerja', c.now, 5)
  if (gate) { commit(c); return gate }
  u.cooldowns.kerja = c.now; u.hp -= 5; u.stats.kerja += 1
  const coins = randInt(c.rng, 50, 130), xp = randInt(c.rng, 10, 18)
  u.coins += coins
  const levels = gainXp(u, xp)
  bumpQuest(u, c.now, 'kerja')
  commit(c)
  return { ok: true, user: u, job: pick(c.rng, JOBS), coins, xp, levels }
}

const GATHER = {
  berburu: { minHp: 15, hpLoss: [8, 15], coins: [10, 40], xp: [15, 25], gear: 'pedang',
    loot: [['daging', 0.85, 1, 2], ['kulit', 0.45, 1, 1], ['herbal', 0.3, 1, 1]] },
  mancing: { minHp: 3, hpLoss: [2, 4], coins: [5, 25], xp: [12, 20], gear: 'pancing',
    loot: [['ikan', 0.95, 1, 3]] },
  nambang: { minHp: 10, hpLoss: [6, 12], coins: [10, 45], xp: [18, 30], gear: 'beliung',
    loot: [['besi', 0.8, 1, 2], ['kayu', 0.4, 1, 2], ['emas', 0.18, 1, 1], ['permata', 0.04, 1, 1]] },
}
export function doGather(db, jid, kind, opts = {}) {
  const def = GATHER[kind]
  if (!def) return fail('kind', 'Aktivitas tidak dikenal.')
  const c = ctx(db, opts); const u = getUser(c.db, jid, c)
  const gate = actionGate(u, kind, c.now, def.minHp)
  if (gate) { commit(c); return gate }
  u.cooldowns[kind] = c.now; u.stats[kind] += 1
  u.hp = Math.max(1, u.hp - randInt(c.rng, ...def.hpLoss))
  const gearBonus = u.inventory[def.gear] ? 1 : 0
  const loot = []
  for (const [id, chance, min, max] of def.loot) {
    if (c.rng() < chance + gearBonus * 0.1) {
      const qty = randInt(c.rng, min, max) + (gearBonus && c.rng() < 0.35 ? 1 : 0)
      addItem(u, id, qty); loot.push({ id, qty })
    }
  }
  if (kind === 'mancing' && u.inventory.umpan) {
    u.inventory.umpan -= 1; if (!u.inventory.umpan) delete u.inventory.umpan
    const qty = randInt(c.rng, 1, 2)
    addItem(u, 'ikan', qty)
    const row = loot.find(l => l.id === 'ikan')
    if (row) row.qty += qty; else loot.push({ id: 'ikan', qty })
  }
  if (!loot.length) { addItem(u, kind === 'mancing' ? 'ikan' : 'kayu', 1); loot.push({ id: kind === 'mancing' ? 'ikan' : 'kayu', qty: 1 }) }
  const coins = randInt(c.rng, ...def.coins) + gearBonus * 10
  const xp = randInt(c.rng, ...def.xp)
  u.coins += coins
  const levels = gainXp(u, xp)
  bumpQuest(u, c.now, 'kumpul')
  commit(c)
  return { ok: true, user: u, kind, loot, coins, xp, levels }
}

export function doAdventure(db, jid, opts = {}) {
  const c = ctx(db, opts); const u = getUser(c.db, jid, c)
  const gate = actionGate(u, 'petualangan', c.now, 29)
  if (gate) { commit(c); return gate }
  u.cooldowns.petualangan = c.now; u.stats.petualangan += 1
  const hpLoss = randInt(c.rng, 15, 35)
  u.hp = Math.max(1, u.hp - hpLoss)
  const coins = randInt(c.rng, 80, 250), xp = randInt(c.rng, 40, 70)
  const lootId = pick(c.rng, ['herbal', 'kayu', 'kulit', 'besi', 'emas', 'permata'])
  const qty = lootId === 'permata' || lootId === 'emas' ? 1 : randInt(c.rng, 1, 3)
  addItem(u, lootId, qty); u.coins += coins
  const levels = gainXp(u, xp)
  bumpQuest(u, c.now, 'adv')
  commit(c)
  return { ok: true, user: u, event: pick(c.rng, ADV_EVENTS), hpLoss, coins, xp, levels, loot: [{ id: lootId, qty }] }
}

export function healUser(db, jid, itemId = '', opts = {}) {
  const c = ctx(db, opts); const u = getUser(c.db, jid, c)
  const missing = u.maxHp - u.hp
  if (!missing) { commit(c); return fail('full', 'HP kamu sudah penuh.') }
  const wanted = itemId ? findItem(itemId)?.id : (u.inventory.potion ? 'potion' : '')
  const healOf = { potion: 60, roti: 20, elixir: missing }
  if (wanted) {
    if (!healOf[wanted]) { commit(c); return fail('item', 'Item itu tidak memulihkan HP. Pakai potion, roti, atau elixir.') }
    if (!u.inventory[wanted]) { commit(c); return fail('stock', `Kamu tidak punya ${ITEMS[wanted].name}. Beli di \`.toko\` ya.`) }
    u.inventory[wanted] -= 1; if (!u.inventory[wanted]) delete u.inventory[wanted]
    const healed = Math.min(missing, healOf[wanted]); u.hp += healed
    commit(c)
    return { ok: true, user: u, healed, used: wanted, cost: 0 }
  }
  // Tanpa item: berobat 1 koin per HP, sebisanya koin yang ada.
  const healed = Math.min(missing, u.coins)
  if (!healed) { commit(c); return fail('coins', 'Koin habis dan tidak ada potion. Kerja dulu pakai `.kerja`.') }
  u.coins -= healed; u.hp += healed
  commit(c)
  return { ok: true, user: u, healed, used: '', cost: healed }
}

// ---- ekonomi ----------------------------------------------------------
export function findItem(query) {
  const q = String(query || '').toLowerCase().replace(/[^a-z]/g, '')
  if (!q) return null
  if (ITEMS[q]) return { id: q, ...ITEMS[q] }
  const hit = Object.entries(ITEMS).find(([, v]) => v.name.toLowerCase().replace(/[^a-z]/g, '') === q)
  return hit ? { id: hit[0], ...hit[1] } : null
}
const validQty = q => Number.isInteger(q) && q >= 1 && q <= 999

export function buyItem(db, jid, query, qty = 1, opts = {}) {
  const item = findItem(query)
  if (!item) return fail('item', 'Item tidak ditemukan. Lihat daftar di `.toko`.')
  if (!item.buy) return fail('item', `${item.name} tidak dijual di toko, dapatnya dari aktivitas RPG.`)
  if (!validQty(qty)) return fail('qty', 'Jumlah harus 1–999.')
  const c = ctx(db, opts); const u = getUser(c.db, jid, c)
  const total = item.buy * qty
  if (u.coins < total) { commit(c); return fail('coins', `Koin kurang: butuh ${fmtCoins(total)}, kamu punya ${fmtCoins(u.coins)}.`) }
  u.coins -= total; addItem(u, item.id, qty)
  commit(c)
  return { ok: true, user: u, item, qty, total }
}
export function sellItem(db, jid, query, qty = 1, opts = {}) {
  const item = findItem(query)
  if (!item) return fail('item', 'Item tidak ditemukan. Cek `.inv`.')
  if (!item.sell) return fail('item', `${item.name} tidak bisa dijual.`)
  const c = ctx(db, opts); const u = getUser(c.db, jid, c)
  const owned = u.inventory[item.id] || 0
  const amount = qty === 'all' ? owned : qty
  if (!validQty(amount)) { commit(c); return fail('qty', owned ? 'Jumlah harus 1–999.' : `Kamu tidak punya ${item.name}.`) }
  if (amount > owned) { commit(c); return fail('stock', `Kamu cuma punya ${owned} ${item.name}.`) }
  u.inventory[item.id] -= amount; if (!u.inventory[item.id]) delete u.inventory[item.id]
  const total = item.sell * amount; u.coins += total
  commit(c)
  return { ok: true, user: u, item, qty: amount, total }
}
export function transferCoins(db, fromJid, toJid, amount, opts = {}) {
  const from = numberOf(fromJid), to = normalizeNum(toJid)
  if (!isValidNum(to)) return fail('target', 'Target tidak valid. Pakai mention, reply, atau nomor 628xxx.')
  if (from === to) return fail('self', 'Tidak bisa transfer ke diri sendiri.')
  if (!Number.isInteger(amount) || amount < 10 || amount > 100000) {
    return fail('amount', 'Jumlah transfer koin game harus 10–100.000.')
  }
  const c = ctx(db, opts)
  const sender = getUser(c.db, from, c)
  if (sender.coins < amount) { commit(c); return fail('coins', `Koin kurang: kamu punya ${fmtCoins(sender.coins)}.`) }
  const receiver = getUser(c.db, to, c)
  sender.coins -= amount; receiver.coins += amount
  commit(c)
  return { ok: true, user: sender, receiver, to, amount }
}
export function leaderboard(db, limit = 10) {
  const r = ensureRpg(db)
  return Object.entries(r.users)
    .map(([num, u]) => ({
      num, masked: maskNum(num), name: cleanText(u.name, 40),
      level: Math.max(1, int(u.level, 1)), xp: Math.max(0, int(u.xp)),
      coins: Math.max(0, int(u.coins)),
    }))
    .sort((a, b) => b.level - a.level || b.xp - a.xp || b.coins - a.coins)
    .slice(0, Math.max(1, Math.min(25, int(limit, 10))))
}

// ---- menfess / anonymous ----------------------------------------------
// Aman: target wajib eksplisit, tanpa link, rate limit, penerima bisa
// blokir pengirim terakhir (tanpa tahu siapa) atau berhenti menerima.
// Isi pesan TIDAK disimpan; yang disimpan cuma timestamp rate limit,
// daftar blokir/opt-out, dan pengirim terakhir per penerima (buat blokir).
const LINK_RE = /(https?:\/\/|www\.|wa\.me\/|chat\.whatsapp\.com)/i
export function checkMenfess(db, fromJid, toRaw, message, opts = {}) {
  const c = ctx(db, opts); const r = ensureRpg(c.db)
  const from = numberOf(fromJid), to = normalizeNum(toRaw)
  const msg = String(message || '').trim()
  if (!isValidNum(to)) return fail('target', 'Target harus nomor eksplisit, contoh `.menfess 6281234567890|halo`.')
  if (from === to) return fail('self', 'Tidak bisa menfess ke diri sendiri.')
  if (!msg) return fail('empty', 'Isi pesannya kosong.')
  if (msg.length > MENFESS.maxLen) return fail('long', `Pesan maksimal ${MENFESS.maxLen} karakter.`)
  if (LINK_RE.test(msg)) return fail('link', 'Menfess tidak boleh berisi link ya.')
  if (r.anon.optOut[to]) return fail('optout', 'Penerima sedang tidak menerima pesan anonim.')
  if ((r.anon.blocks[to] || []).includes(from)) return fail('blocked', 'Kamu diblokir penerima untuk pesan anonim.')
  const stamps = (r.anon.rate[from] || []).filter(t => c.now - t < 86400000)
  r.anon.rate[from] = stamps
  if (stamps.length && c.now - stamps[stamps.length - 1] < MENFESS.cooldown) {
    return fail('cooldown', `Tunggu ${fmtWait(MENFESS.cooldown - (c.now - stamps[stamps.length - 1]))} sebelum menfess lagi.`)
  }
  if (stamps.filter(t => c.now - t < 3600000).length >= MENFESS.perHour) {
    return fail('rate', `Batas ${MENFESS.perHour} menfess per jam tercapai. Istirahat dulu ya.`)
  }
  if (stamps.length >= MENFESS.perDay) {
    return fail('rate', `Batas ${MENFESS.perDay} menfess per hari tercapai.`)
  }
  return { ok: true, from, to, message: msg }
}
// Dipanggil SETELAH pesan berhasil terkirim, biar kiriman gagal tidak
// memakan kuota dan tidak mengubah pengirim-terakhir penerima.
export function recordMenfess(db, fromJid, toRaw, opts = {}) {
  const c = ctx(db, opts); const r = ensureRpg(c.db)
  const from = numberOf(fromJid), to = normalizeNum(toRaw)
  r.anon.rate[from] = [...(r.anon.rate[from] || []).filter(t => c.now - t < 86400000), c.now]
  r.anon.lastFrom[to] = from
  commit(c)
  return { ok: true, from, to }
}
function anonTarget(r, jid, targetRaw) {
  const num = numberOf(jid)
  const to = targetRaw ? normalizeNum(targetRaw) : (r.anon.lastFrom[num] || '')
  if (!to || !isValidNum(to)) return null
  return to
}
export function blockAnon(db, jid, targetRaw = '', opts = {}) {
  const c = ctx(db, opts); const r = ensureRpg(c.db)
  const num = numberOf(jid), to = anonTarget(r, jid, targetRaw)
  if (!to) return fail('none', 'Belum ada pengirim anonim terakhir. Pakai `.anonblock 628xxx` buat blokir nomor tertentu.')
  if (to === num) return fail('self', 'Tidak bisa memblokir diri sendiri.')
  r.anon.blocks[num] = [...new Set([...(r.anon.blocks[num] || []), to])]
  commit(c)
  return { ok: true, blockedCount: r.anon.blocks[num].length, explicit: !!targetRaw }
}
export function unblockAnon(db, jid, targetRaw = '', opts = {}) {
  const c = ctx(db, opts); const r = ensureRpg(c.db)
  const num = numberOf(jid), to = anonTarget(r, jid, targetRaw)
  if (!to) return fail('none', 'Sebut nomornya ya, contoh `.anonunblock 628xxx`.')
  const before = (r.anon.blocks[num] || []).length
  r.anon.blocks[num] = (r.anon.blocks[num] || []).filter(n => n !== to)
  commit(c)
  return { ok: true, removed: before - r.anon.blocks[num].length, blockedCount: r.anon.blocks[num].length }
}
export function setAnonOptOut(db, jid, optOut, opts = {}) {
  const c = ctx(db, opts); const r = ensureRpg(c.db)
  const num = numberOf(jid)
  if (optOut) r.anon.optOut[num] = true; else delete r.anon.optOut[num]
  commit(c)
  return { ok: true, optOut: !!optOut }
}

// ---- store (katalog admin, bukan transaksi) ----------------------------
// Daftar produk/jasa yang dikelola owner/admin grup. Bot hanya
// menampilkan katalog; pembayaran tidak diproses bot sama sekali.
export const listStore = db => [...ensureRpg(db).store]
export function addStore(db, { name, price, desc = '', by = '' } = {}, opts = {}) {
  const c = ctx(db, opts); const r = ensureRpg(c.db)
  const cleanName = cleanText(name, 60), cleanPrice = cleanText(price, 24), cleanDesc = cleanText(desc, 160)
  if (!cleanName || !cleanPrice) return fail('format', 'Format: `.addstore Nama|Harga|Deskripsi`')
  if (LINK_RE.test(`${name} ${desc}`)) return fail('link', 'Store tidak boleh berisi link ya.')
  if (r.store.length >= STORE_MAX) return fail('full', `Store penuh (maks ${STORE_MAX} item). Hapus dulu pakai \`.delstore\`.`)
  if (r.store.some(i => i.name.toLowerCase() === cleanName.toLowerCase())) {
    return fail('dup', 'Nama itu sudah ada di store.')
  }
  const item = { id: ++r.storeSeq, name: cleanName, price: cleanPrice, desc: cleanDesc, by: numberOf(by), at: c.now }
  r.store.push(item)
  commit(c)
  return { ok: true, item }
}
export function delStore(db, query, opts = {}) {
  const c = ctx(db, opts); const r = ensureRpg(c.db)
  const q = cleanText(query, 60).toLowerCase()
  const idx = r.store.findIndex(i => String(i.id) === q || i.name.toLowerCase() === q)
  if (idx < 0) return fail('none', 'Item store tidak ditemukan. Cek `.store`.')
  const [item] = r.store.splice(idx, 1)
  commit(c)
  return { ok: true, item }
}

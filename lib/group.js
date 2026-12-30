// Fitur grup Rinara-MD murni Baileys, tanpa API luar.
// Setting per grup di database.json: db.groups[chatId] = {...}
import { loadDb, saveDb, numberOf } from './premium.js'

export const DEFAULT_WELCOME = '👋 Halo @user, selamat datang di *@group*!\nPerkenalkan diri ya. Ketik `.menu` buat lihat fitur bot.'
export const DEFAULT_GOODBYE = '👋 @user keluar dari *@group*. Semoga tetap berkarya!'

export function groupSettings(chat, db = loadDb()) {
  return {
    welcome: false, goodbye: false,
    welcomeText: DEFAULT_WELCOME, goodbyeText: DEFAULT_GOODBYE,
    antilink: !!db.antilink?.[chat], antispam: false, autoacc: false,
    // mute: command member diabaikan, admin tetap dilayani.
    // antitoxic + badwords custom per grup; antilink per jenis link.
    mute: false, antitoxic: false, badwords: [],
    antilinkgc: false, antilinkwa: false, antilinktt: false,
    antilinkig: false, antilinkyt: false, antilinkfb: false, antilinktg: false,
    vote: null,
    opentime: '', closetime: '',
    ...(db.groups?.[chat] || {}),
  }
}
export function setGroupSetting(chat, patch, db = loadDb()) {
  db.groups = db.groups || {}
  db.groups[chat] = { ...groupSettings(chat, db), ...patch }
  // jaga kompatibilitas lama
  if ('antilink' in patch) { db.antilink = db.antilink || {}; db.antilink[chat] = !!patch.antilink }
  saveDb(db)
  return db.groups[chat]
}
export const antilinkOn = (chat, db) => groupSettings(chat, db).antilink
export const antispamOn = (chat, db) => groupSettings(chat, db).antispam

export function renderWelcome(template, { userJid, groupName }) {
  return String(template || '')
    .replaceAll('@user', '@' + numberOf(userJid))
    .replaceAll('@group', groupName || 'grup ini')
}

const LINK_RE = /(https?:\/\/|www\.|chat\.whatsapp\.com\/|wa\.me\/)\S+/i
export const hasLink = text => LINK_RE.test(text || '')

// Antispam: >5 pesan dalam 10 detik dari orang sama di grup sama.
const spamWindow = new Map()
export function isSpam(chat, sender, now = Date.now()) {
  const key = chat + '|' + sender
  const arr = (spamWindow.get(key) || []).filter(t => now - t < 10000)
  arr.push(now)
  spamWindow.set(key, arr)
  return arr.length > 5
}
export function resetSpam() { spamWindow.clear() }

export function countChat(chat, sender, db = loadDb()) {
  db.groups = db.groups || {}
  const g = db.groups[chat] = db.groups[chat] || {}
  g.chatCounts = g.chatCounts || {}
  const num = numberOf(sender)
  g.chatCounts[num] = (g.chatCounts[num] || 0) + 1
  saveDb(db)
  return g.chatCounts[num]
}
export function topChat(chat, db = loadDb(), limit = 10) {
  return Object.entries(db.groups?.[chat]?.chatCounts || {})
    .sort((a, b) => b[1] - a[1]).slice(0, limit)
}

// Target kick/add/dll: mention, reply, atau nomor-nomor di teks.
export function parseTargets(m, text) {
  const fromText = (text || '').match(/\+?\d[\d\s-]{8,}\d/g) || []
  const jids = [
    ...(m.mentionedJid || []),
    ...(m.quoted?.sender ? [m.quoted.sender] : []),
    ...fromText.map(n => n.replace(/\D/g, '').replace(/^0/, '62') + '@s.whatsapp.net'),
  ]
  return [...new Set(jids.filter(j => j && !j.endsWith('@g.us')))]
}

export const parseOnOff = text => {
  const t = (text || '').trim().toLowerCase()
  if (/^(on|nyala|hidup|aktif)$/.test(t)) return true
  if (/^(off|mati|nonaktif)$/.test(t)) return false
  return null
}
export const validClock = text => /^([01]\d|2[0-3]):[0-5]\d$/.test((text || '').trim())
export const nowClockWib = (now = new Date()) =>
  now.toLocaleTimeString('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false })

// ---- Antilink per jenis: hanya jenis yang dinyalakan yang dihapus.
// .antilink umum tetap menghapus semua link (hasLink di atas).
export const LINK_TYPES = {
  gc: { label: 'link grup WA', re: /chat\.whatsapp\.com\//i },
  wa: { label: 'link WA (wa.me)', re: /(wa\.me\/|api\.whatsapp\.com\/)/i },
  tt: { label: 'link TikTok', re: /(tiktok\.com\/|vt\.tiktok\.com\/|vm\.tiktok\.com\/)/i },
  ig: { label: 'link Instagram', re: /(instagram\.com\/|instagr\.am\/)/i },
  yt: { label: 'link YouTube', re: /(youtube\.com\/|youtu\.be\/)/i },
  fb: { label: 'link Facebook', re: /(facebook\.com\/|fb\.watch\/|fb\.com\/)/i },
  tg: { label: 'link Telegram', re: /(t\.me\/|telegram\.me\/|telegram\.dog\/)/i },
}
// Return label jenis link yang kena + sedang nyala, atau null.
export function linkTypeHit(text, settings = {}) {
  for (const [type, { label, re }] of Object.entries(LINK_TYPES)) {
    if (settings['antilink' + type] && re.test(text || '')) return label
  }
  return null
}

// ---- Antitoxic: daftar bawaan kecil + kata custom per grup.
// Cocok per kata utuh (token), bukan substring, biar kata wajar yang
// mengandung potongan kata kasar tidak ikut kena.
export const DEFAULT_BADWORDS = [
  'anjing', 'bangsat', 'bajingan', 'kontol', 'memek', 'ngentot',
  'jancok', 'asu', 'goblok', 'tolol', 'kampret', 'brengsek',
]
const normWord = w => String(w || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').trim()
export function findBadword(text, custom = []) {
  const hay = ' ' + normWord(text).replace(/\s+/g, ' ') + ' '
  for (const w of [...DEFAULT_BADWORDS, ...(custom || [])]) {
    const word = normWord(w)
    if (word && hay.includes(' ' + word + ' ')) return word
  }
  return null
}
export const cleanBadword = text => normWord(text).replace(/\s+/g, ' ').slice(0, 40)

// ---- Sider: member yang belum pernah tercatat chat di grup ini.
// chatCounts dikunci nomor; peserta bisa LID, jadi cek id + phoneNumber.
export function silentMembers(participants = [], chatCounts = {}, excludeNumbers = []) {
  const excl = new Set(excludeNumbers.map(numberOf).filter(Boolean))
  return participants.filter(p => {
    const nums = [p.id, p.phoneNumber, p.lid].map(numberOf).filter(Boolean)
    if (nums.some(n => excl.has(n))) return false
    return !nums.some(n => (chatCounts[n] || 0) > 0)
  })
}

// ---- Vote sederhana per grup: satu suara per orang, boleh ganti.
// db.groups[chat].vote = { topic, by, at, up: {nomor:1}, down: {nomor:1} }
export function getVote(chat, db = loadDb()) {
  return db.groups?.[chat]?.vote || null
}
export function startVote(chat, topic, by, db = loadDb()) {
  db.groups = db.groups || {}
  const g = db.groups[chat] = db.groups[chat] || {}
  g.vote = { topic: String(topic).slice(0, 200), by: numberOf(by), at: Date.now(), up: {}, down: {} }
  saveDb(db)
  return g.vote
}
export function castVote(chat, sender, dir, db = loadDb()) {
  const vote = getVote(chat, db)
  if (!vote) return null
  const num = numberOf(sender)
  vote.up = vote.up || {}; vote.down = vote.down || {}
  delete vote.up[num]; delete vote.down[num]
  vote[dir === 'down' ? 'down' : 'up'][num] = 1
  saveDb(db)
  return vote
}
export function delVote(chat, db = loadDb()) {
  const vote = getVote(chat, db)
  if (vote && db.groups?.[chat]) { db.groups[chat].vote = null; saveDb(db) }
  return vote
}
export const voteCounts = vote => ({
  up: Object.keys(vote?.up || {}).length,
  down: Object.keys(vote?.down || {}).length,
})

// ---- Ephemeral (pesan sementara): on = 24 jam, atau durasi eksplisit.
export const EPHEMERAL_OPTIONS = { '24jam': 86400, '7hari': 604800, '90hari': 7776000 }
export function parseEphemeral(text) {
  const t = String(text || '').trim().toLowerCase().replace(/\s+/g, '')
  if (/^(off|mati|nonaktif)$/.test(t)) return 0
  if (/^(on|nyala|hidup|aktif)$/.test(t)) return EPHEMERAL_OPTIONS['24jam']
  if (t in EPHEMERAL_OPTIONS) return EPHEMERAL_OPTIONS[t]
  if (/^24(j|jam)$/.test(t) || t === '1hari') return 86400
  if (/^7(hari|d)$/.test(t)) return 604800
  if (/^90(hari|d)$/.test(t)) return 7776000
  return null
}
export const ephemeralLabel = seconds =>
  seconds === 0 ? 'mati' : seconds === 86400 ? '24 jam'
    : seconds === 604800 ? '7 hari' : seconds === 7776000 ? '90 hari'
    : `${seconds} detik`

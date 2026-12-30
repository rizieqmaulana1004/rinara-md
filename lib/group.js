// Fitur grup Rinara-MD murni Baileys, tanpa API luar.
// Setting per grup di database.json: db.groups[chatId] = {...}
import { loadDb, saveDb, numberOf } from './premium.js'

export const DEFAULT_WELCOME = '╭─❒ 🌙 *SELAMAT DATANG*\n│ 👋 Halo @user!\n│ Kamu sekarang di *@group*.\n│\n│ Perkenalkan diri ya, dan baca deskripsi grup.\n│ Selamat belajar & berkarya bersama AKSPEN RUSA.\n│ Ketik `.menu` buat lihat fitur bot.\n╰──────────────❒'
export const DEFAULT_GOODBYE = '╭─❒ 🌙 *SAMPAI JUMPA*\n│ 👋 @user keluar dari *@group*.\n│ Semoga tetap berkarya!\n╰──────────────❒'

export function groupSettings(chat, db = loadDb()) {
  return {
    welcome: false, goodbye: false,
    welcomeText: DEFAULT_WELCOME, goodbyeText: DEFAULT_GOODBYE,
    antilink: !!db.antilink?.[chat], antispam: false, autoacc: false,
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

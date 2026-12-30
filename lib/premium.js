// Sistem premium Rinara-MD (dipertahankan dari versi lama, ditulis bersih).
// Data di database.json lokal bot: { premium: { "628xxx": expiryEpochMs } }
// Premium = limit analisis lebih besar + jeda lebih singkat. Owner selalu premium.
import { readFileSync, writeFileSync, existsSync } from 'fs'
import { config } from '../config.js'

const DB = new URL('../database.json', import.meta.url)
export const numberOf = jid => (jid || '').split('@')[0].split(':')[0].replace(/\D/g, '')

export function loadDb() {
  try { return existsSync(DB) ? JSON.parse(readFileSync(DB, 'utf8')) : {} } catch { return {} }
}
export function saveDb(db) { writeFileSync(DB, JSON.stringify(db, null, 2)) }

export function isOwner(jid) {
  return config.owners.map(n => n.replace(/\D/g, '')).includes(numberOf(jid))
}
export function premiumUntil(jid, db = loadDb()) {
  return db.premium?.[numberOf(jid)] || 0
}
export function isPremium(jid, db = loadDb()) {
  return isOwner(jid) || premiumUntil(jid, db) > Date.now()
}
export function addPremium(number, days, db = loadDb()) {
  const num = number.replace(/\D/g, '')
  db.premium = db.premium || {}
  const base = Math.max(Date.now(), db.premium[num] || 0)
  db.premium[num] = base + days * 86400000
  saveDb(db)
  return db.premium[num]
}
export function delPremium(number, db = loadDb()) {
  const num = number.replace(/\D/g, '')
  if (db.premium) delete db.premium[num]
  saveDb(db)
}
export function listPremium(db = loadDb()) {
  return Object.entries(db.premium || {})
    .filter(([, until]) => until > Date.now())
    .sort((a, b) => a[1] - b[1])
}
export const fmtDate = ms => new Date(ms).toLocaleDateString('id-ID', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta',
})

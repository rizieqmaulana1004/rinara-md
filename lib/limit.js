// Limit harian Rinara-MD: free terbatas, premium tanpa limit.
// Harga/pembayaran TIDAK di-hardcode: premium diaktifkan owner manual
// (.addprem) sesudah pembayaran di luar bot. Reset tengah malam WIB.
import { loadDb, saveDb, isPremium, isOwner, numberOf } from './premium.js'
import { err } from './ui.js'

export const FREE_DAILY_LIMIT = parseInt(process.env.FREE_DAILY_LIMIT || '20', 10)
export const FREE_DAILY_ANALYSIS = parseInt(process.env.FREE_DAILY_ANALYSIS || '3', 10)
const ANALYSIS = new Set(['analisis', 'dialog', 'narasi'])
// Command yang tidak makan limit: menu/info/cek status.
const EXEMPT = new Set(['menu', 'akspen', 'info', 'premium', 'limit', 'ping',
  // belajar inti web versi WA tidak makan limit: baca per bagian dan
  // jawab tes bisa banyak pesan, sama kayak gratis di web
  'materi', 'baca', 'lanjut', 'tes', 'batal', 'progres', 'tautkan', 'akunku', 'putuskan',
  // command grup/admin tidak makan limit free
  'infogrup', 'listadmin', 'totalchat', 'tagall', 'hidetag', 'tagadmin', 'polling', 'del',
  'welcome', 'goodbye', 'antilink', 'antispam', 'autoacc', 'setwelcome', 'setbye', 'open', 'close',
  'opentime', 'closetime', 'lockinfo', 'unlockinfo', 'setname', 'setdesc', 'setpp', 'delpp',
  'linkgrup', 'resetlink', 'acc', 'reject', 'kick', 'add', 'promote', 'demote'])

export const todayWib = (now = new Date()) =>
  now.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' }) // YYYY-MM-DD

export function usageOf(jid, db = loadDb(), day = todayWib()) {
  const row = db.usage?.[numberOf(jid)]
  if (!row || row.day !== day) return { day, total: 0, analysis: 0 }
  return row
}

// Cek + catat pemakaian. Return {ok, premium, remaining, analysisRemaining, reason}
export function consume(jid, command, db = loadDb(), day = todayWib()) {
  if (isOwner(jid) || isPremium(jid, db)) {
    return { ok: true, premium: true, remaining: Infinity, analysisRemaining: Infinity }
  }
  if (EXEMPT.has(command)) {
    const u = usageOf(jid, db, day)
    return { ok: true, premium: false, remaining: FREE_DAILY_LIMIT - u.total, analysisRemaining: FREE_DAILY_ANALYSIS - u.analysis }
  }
  const u = usageOf(jid, db, day)
  const isAnalysis = ANALYSIS.has(command)
  if (isAnalysis && u.analysis >= FREE_DAILY_ANALYSIS) {
    return { ok: false, premium: false, remaining: FREE_DAILY_LIMIT - u.total, analysisRemaining: 0, reason: 'analysis' }
  }
  if (u.total >= FREE_DAILY_LIMIT) {
    return { ok: false, premium: false, remaining: 0, analysisRemaining: FREE_DAILY_ANALYSIS - u.analysis, reason: 'daily' }
  }
  u.total += 1
  if (isAnalysis) u.analysis += 1
  db.usage = db.usage || {}
  db.usage[numberOf(jid)] = u
  saveDb(db)
  return { ok: true, premium: false, remaining: FREE_DAILY_LIMIT - u.total, analysisRemaining: FREE_DAILY_ANALYSIS - u.analysis }
}

export function limitMessage(result) {
  return err('Limit Hari Ini Habis', result.reason==='analysis'
    ? `Limit analisis free habis (${FREE_DAILY_ANALYSIS}/hari).
⭐ Premium tanpa limit, hubungi admin AKSPEN.
Reset tengah malam WIB.`
    : `Limit free habis (${FREE_DAILY_LIMIT} command/hari).
⭐ Premium tanpa limit, hubungi admin AKSPEN.
Reset tengah malam WIB.`)
}

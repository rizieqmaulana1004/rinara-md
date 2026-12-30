// Router command Rinara-MD: muat plugin dari plugins/, saring mode
// self/owner/admin, antilink grup. Tanpa plugin warisan.
import { readdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import { config } from './config.js'
import { groupSettings, hasLink, isSpam, countChat, linkTypeHit, findBadword } from './lib/group.js'
import { consume, limitMessage } from './lib/limit.js'
import { err } from './lib/ui.js'
import { belajar } from './lib/belajar.js'
import { resolveAlias } from './lib/aliases.js'

const root = dirname(fileURLToPath(import.meta.url))
export const state = { selfMode: config.selfMode }
let plugins = []

export async function loadPlugins() {
  plugins = []
  const base = join(root, 'plugins')
  // Whitelist: hanya plugin AKSPEN/grup/owner yang dimuat, folder lain diabaikan.
  // Whitelist file eksplisit: file lama/sisa di repo tidak ikut dimuat.
  const allowed = {
    akspen: ['analisis.js', 'belajar.js', 'daftar.js', 'limit.js', 'materi-novel.js', 'menu.js', 'tools.js'],
    grup: ['grup.js'],
    fun: ['fun.js'],
    rpg: ['rpg.js'],
    islami: ['islami.js'],
    'tools-lokal': ['konverter.js'],
    scrape: ['scrape.js'],
    owner: ['owner.js', 'premium.js'],
  }
  for (const [dirName, files] of Object.entries(allowed)) {
    for (const file of files) {
      const dir = { name: dirName }
      const mod = await import(pathToFileURL(join(base, dir.name, file)).href)
      if (mod.default?.command) plugins.push(mod.default)
    }
  }
  return plugins
}

export function extractText(msg) {
  const m = msg?.message
  if (!m) return ''
  return m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption ||
    m.videoMessage?.caption || ''
}

export function parseCommand(text, prefix = config.prefix) {
  if (!text.startsWith(prefix)) return null
  const body = text.slice(prefix.length).trim()
  if (!body) return null
  const [command, ...rest] = body.split(/\s+/)
  return resolveAlias(command.toLowerCase(), rest.join(' '))
}

const numberOf = jid => (jid || '').split('@')[0].split(':')[0].replace(/\D/g, '')

// Nomor Indonesia: 08xx -> 628xx, buang +/spasi/tanda baca.
export function normalizeNumber(value) {
  let n = String(value || '').split('@')[0].split(':')[0].replace(/\D/g, '')
  if (n.startsWith('0')) n = '62' + n.slice(1)
  return n
}
export const ownerNumbers = () => config.owners.map(normalizeNumber).filter(n => n.length >= 10)
export const maskNumber = n => { const s = normalizeNumber(n); return s.length > 7 ? s.slice(0, 4) + '***' + s.slice(-4) : '***' }
const debug = (...a) => { if (process.env.BOT_DEBUG === '1') console.log('[rinara-debug]', ...a) }

// WhatsApp sekarang sering mengirim pengirim sebagai LID (xxx@lid), bukan
// nomor telepon. Nomor asli ada di remoteJidAlt/participantAlt, atau bisa
// ditukar lewat lidMapping Baileys. Tanpa ini owner tidak pernah dikenali
// dan mode self membuang semua command diam-diam.
export async function resolveSenderJid(conn, raw) {
  const key = raw?.key || {}
  const isGroup = (key.remoteJid || '').endsWith('@g.us')
  const candidates = isGroup
    ? [key.participantAlt, key.participant, key.remoteJidAlt]
    : [key.remoteJidAlt, key.participantAlt, key.remoteJid, key.participant]
  const phone = candidates.find(j => j?.endsWith('@s.whatsapp.net'))
  if (phone) return phone
  const lid = candidates.find(j => j?.endsWith('@lid'))
  if (lid) {
    try {
      const pn = await conn?.signalRepository?.lidMapping?.getPNForLID?.(lid)
      if (pn) return pn.includes('@') ? pn : pn + '@s.whatsapp.net'
    } catch { /* lanjut fallback */ }
    try {
      const found = await conn?.findUserId?.(lid)
      const pn = found?.phoneNumber || found?.pn
      if (pn) return pn.includes('@') ? pn : pn + '@s.whatsapp.net'
    } catch { /* lanjut fallback */ }
    return lid
  }
  return candidates.find(Boolean) || ''
}

export async function handleMessage(conn, raw) {
  const chat = raw.key.remoteJid
  if (!chat || chat === 'status@broadcast') return
  const isGroup = chat.endsWith('@g.us')
  const text = extractText(raw)
  // fromMe = pesan dari nomor bot sendiri (termasuk balasan bot): buang biar
  // tidak loop, kecuali owner ngetes dari chat diri-sendiri nomor bot.
  const botNumbers = [conn.user?.id, conn.user?.lid].map(normalizeNumber).filter(Boolean)
  const selfChat = !isGroup && botNumbers.includes(normalizeNumber(chat))
  if (raw.key.fromMe && !selfChat) return
  const sender = raw.key.fromMe ? (conn.user?.id || chat) : await resolveSenderJid(conn, raw)
  // Chat diri-sendiri nomor bot = yang pegang sesi bot, perlakukan owner.
  // Balasan bot di chat itu tidak diawali prefix, jadi tidak loop.
  const isOwner = ownerNumbers().includes(normalizeNumber(sender)) || (raw.key.fromMe && selfChat)
  debug('pesan', { chat: isGroup ? 'grup' : 'pribadi', fromMe: !!raw.key.fromMe,
    senderDomain: (sender || '').split('@')[1] || '-', sender: maskNumber(sender),
    isOwner, selfMode: state.selfMode, command: parseCommand(text)?.command || '-' })

  const m = {
    raw, chat, sender, isGroup, text,
    mentionedJid: raw.message?.extendedTextMessage?.contextInfo?.mentionedJid || [],
    quoted: null,
    // reply teks biasa; reply({image, caption}) / replyImage(url,
    // caption) kirim gambar header + caption (menu premium).
    // Caption WA maks ~1024 karakter: menu kirim gambar+caption
    // ringkas dulu, isi menu menyusul sebagai teks.
    reply: (t) => (t && typeof t === 'object' && t.image)
      ? conn.sendMessage(chat, { image: { url: t.image }, caption: t.caption || '' }, { quoted: raw })
      : conn.sendMessage(chat, { text: t, linkPreview: null }, { quoted: raw }),
    replyImage: (url, caption = '') =>
      conn.sendMessage(chat, { image: { url }, caption }, { quoted: raw }),
  }
  const quotedCtx = raw.message?.extendedTextMessage?.contextInfo
  if (quotedCtx?.quotedMessage) {
    m.quoted = {
      text: extractText({ message: quotedCtx.quotedMessage }),
      sender: quotedCtx.participant || '',
      raw: quotedCtx.quotedMessage,
      key: { remoteJid: chat, fromMe: false, id: quotedCtx.stanzaId, participant: quotedCtx.participant || undefined },
    }
  }

  // Fitur grup murni Baileys: hitung chat, antilink (umum + per
  // jenis), antispam, antitoxic. Admin & owner tidak kena hapus.
  const gs = isGroup ? groupSettings(chat) : null
  if (isGroup) {
    countChat(chat, sender)
    const linkHit = gs.antilink && hasLink(text)
    const typeHit = linkHit ? null : linkTypeHit(text, gs)
    const spamHit = gs.antispam && isSpam(chat, sender)
    const toxicHit = gs.antitoxic ? findBadword(text, gs.badwords) : null
    if ((linkHit || typeHit || spamHit || toxicHit) && !isOwner) {
      try {
        const meta = await conn.groupMetadata(chat)
        const senderAdmin = meta.participants.find(p => p.id === sender || normalizeNumber(p.id) === normalizeNumber(sender) || p.phoneNumber === sender || p.lid === sender)?.admin
        if (!senderAdmin) {
          await conn.sendMessage(chat, { delete: raw.key })
          await m.reply(err('Grup AKSPEN', toxicHit
            ? 'Jaga bahasa ya, pesan berkata kasar dihapus.'
            : spamHit && !linkHit && !typeHit
              ? 'Jangan spam ya, pesanmu dihapus.'
              : `${typeHit ? typeHit[0].toUpperCase() + typeHit.slice(1) : 'Link'} tidak boleh dibagikan di grup ini ya.`))
          return
        }
      } catch { /* bot bukan admin / gagal hapus: diamkan */ }
    }
  }

  const parsed = parseCommand(text)
  if (!parsed) {
    // Chat biasa: jawaban Tes Pemahaman (A/B/C/D atau 1-4, atau batal)
    // dari pengirim yang lagi tes di chat ini. Selain itu abaikan.
    if (state.selfMode && !isOwner) return
    // Grup di-mute: bot diam buat member, admin/owner tetap dilayani.
    if (gs?.mute && !isOwner) {
      const meta = await conn.groupMetadata(chat).catch(() => null)
      const senderAdmin = meta?.participants.find(p => p.id === sender || normalizeNumber(p.id) === normalizeNumber(sender) || p.phoneNumber === sender || p.lid === sender)?.admin
      if (!senderAdmin) return
    }
    await belajar.handleAnswer(m).catch(e => console.error('[tes]', e.message))
    return
  }
  if (state.selfMode && !isOwner) {
    console.log(`[rinara] .${parsed.command} ditolak mode self: pengirim ${maskNumber(sender)} (${(sender || '').split('@')[1] || '-'}) bukan owner. Cek owners di config.js / env OWNER_NUMBERS, atau BOT_DEBUG=1 buat detail.`)
    return
  }

  const plugin = plugins.find(p =>
    (p.command instanceof RegExp ? p.command.test(parsed.command)
      : [].concat(p.command).includes(parsed.command)))
  if (!plugin) return
  if (plugin.owner && !isOwner) return m.reply(err('Rinara-MD','Khusus owner bot.'))
  if (plugin.group && !isGroup) return m.reply(err('Rinara-MD','Command ini khusus di grup.'))

  let groupMetadata = null, isAdmin = false, isBotAdmin = false
  if (isGroup) {
    groupMetadata = await conn.groupMetadata(chat).catch(() => null)
    if (groupMetadata) {
      const samePerson = (p, jid) => p.id === jid || p.phoneNumber === jid || p.lid === jid ||
        (normalizeNumber(p.id) && normalizeNumber(p.id) === normalizeNumber(jid))
      isAdmin = !!groupMetadata.participants.find(p => samePerson(p, sender))?.admin || isOwner
      isBotAdmin = !!groupMetadata.participants.find(p =>
        samePerson(p, conn.user?.id) || (conn.user?.lid && samePerson(p, conn.user.lid)))?.admin
    }
  }
  if (plugin.admin && !isAdmin) return m.reply(err('Grup AKSPEN','Khusus admin grup ya.'))
  // Mute grup: command member diabaikan diam-diam (termasuk .mute
  // dari member), command admin grup/owner tetap jalan — jadi admin
  // selalu bisa .mute off lagi.
  if (gs?.mute && !isAdmin && !isOwner) return

  // Limit harian: free terbatas, premium/owner tanpa limit.
  const quota = consume(sender, parsed.command, undefined, undefined, parsed.text)
  if (!quota.ok) return m.reply(limitMessage(quota))

  try {
    await plugin(m, { conn, ...parsed, isOwner, isAdmin, isBotAdmin, groupMetadata, state })
  } catch (e) {
    console.error(`[${parsed.command}]`, e.message)
    await m.reply(err('Rinara-MD','Ada gangguan, coba lagi sebentar ya.')).catch(() => {})
  }
}

// Router command Rinara-MD: muat plugin dari plugins/, saring mode
// self/owner/admin, antilink grup. Tanpa plugin warisan.
import { readdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import { config } from './config.js'
import { groupSettings, hasLink, isSpam, countChat } from './lib/group.js'
import { consume, limitMessage } from './lib/limit.js'

const root = dirname(fileURLToPath(import.meta.url))
export const state = { selfMode: config.selfMode }
let plugins = []

export async function loadPlugins() {
  plugins = []
  const base = join(root, 'plugins')
  // Whitelist: hanya plugin AKSPEN/grup/owner yang dimuat, folder lain diabaikan.
  // Whitelist file eksplisit: file lama/sisa di repo tidak ikut dimuat.
  const allowed = {
    akspen: ['analisis.js', 'daftar.js', 'limit.js', 'materi-novel.js', 'menu.js', 'tools.js'],
    grup: ['grup.js'],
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
  return { command: command.toLowerCase(), text: rest.join(' ') }
}

const numberOf = jid => (jid || '').split('@')[0].split(':')[0].replace(/\D/g, '')

export async function handleMessage(conn, raw) {
  const chat = raw.key.remoteJid
  if (!chat || chat === 'status@broadcast' || raw.key.fromMe) return
  const isGroup = chat.endsWith('@g.us')
  const sender = isGroup ? (raw.key.participant || '') : chat
  const text = extractText(raw)
  const isOwner = config.owners.map(n => n.replace(/\D/g, '')).includes(numberOf(sender))

  const m = {
    raw, chat, sender, isGroup, text,
    mentionedJid: raw.message?.extendedTextMessage?.contextInfo?.mentionedJid || [],
    quoted: null,
    reply: (t) => conn.sendMessage(chat, { text: t }, { quoted: raw }),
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

  // Fitur grup murni Baileys: hitung chat, antilink, antispam.
  if (isGroup) {
    countChat(chat, sender)
    const gs = groupSettings(chat)
    const linkHit = gs.antilink && hasLink(text)
    const spamHit = gs.antispam && isSpam(chat, sender)
    if ((linkHit || spamHit) && !isOwner) {
      try {
        const meta = await conn.groupMetadata(chat)
        const senderAdmin = meta.participants.find(p => p.id === sender)?.admin
        if (!senderAdmin) {
          await conn.sendMessage(chat, { delete: raw.key })
          await m.reply(linkHit ? 'Link tidak boleh dibagikan di grup ini ya.' : 'Jangan spam ya, pesanmu dihapus.')
          return
        }
      } catch { /* bot bukan admin / gagal hapus: diamkan */ }
    }
  }

  const parsed = parseCommand(text)
  if (!parsed) return
  if (state.selfMode && !isOwner) return

  const plugin = plugins.find(p =>
    (p.command instanceof RegExp ? p.command.test(parsed.command)
      : [].concat(p.command).includes(parsed.command)))
  if (!plugin) return
  if (plugin.owner && !isOwner) return m.reply('Khusus owner bot.')
  if (plugin.group && !isGroup) return m.reply('Command ini khusus di grup.')

  let groupMetadata = null, isAdmin = false, isBotAdmin = false
  if (isGroup) {
    groupMetadata = await conn.groupMetadata(chat).catch(() => null)
    if (groupMetadata) {
      isAdmin = !!groupMetadata.participants.find(p => p.id === sender)?.admin || isOwner
      isBotAdmin = !!groupMetadata.participants.find(p => numberOf(p.id) === numberOf(conn.user?.id))?.admin
    }
  }
  if (plugin.admin && !isAdmin) return m.reply('Khusus admin grup ya.')

  // Limit harian: free terbatas, premium/owner tanpa limit.
  const quota = consume(sender, parsed.command)
  if (!quota.ok) return m.reply(limitMessage(quota))

  try {
    await plugin(m, { conn, ...parsed, isOwner, isAdmin, isBotAdmin, groupMetadata, state })
  } catch (e) {
    console.error(`[${parsed.command}]`, e.message)
    await m.reply('Ada gangguan, coba lagi sebentar ya.').catch(() => {})
  }
}

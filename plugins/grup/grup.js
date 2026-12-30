// Manajemen grup AKSPEN seperlunya. Semua butuh pengirim admin grup;
// kick/promote/demote/antilink juga butuh bot jadi admin grup.
import { readFileSync, writeFileSync, existsSync } from 'fs'

const DB = new URL('../../database.json', import.meta.url)
function loadDb() {
  try { return existsSync(DB) ? JSON.parse(readFileSync(DB, 'utf8')) : {} } catch { return {} }
}
function saveDb(db) { writeFileSync(DB, JSON.stringify(db, null, 2)) }

export function antilinkOn(chat) { return !!loadDb().antilink?.[chat] }

let handler = async (m, { conn, command, text, isAdmin, isBotAdmin, groupMetadata }) => {
  const cmd = command.toLowerCase()
  if (!m.isGroup) return m.reply('Command ini khusus di grup.')
  if (!isAdmin) return m.reply('Khusus admin grup ya.')

  if (cmd === 'infogrup') {
    const admins = groupMetadata.participants.filter(p => p.admin).length
    return m.reply(`*Info Grup*\n\nNama: ${groupMetadata.subject}\nMember: ${groupMetadata.participants.length}\nAdmin: ${admins}\nAntilink: ${antilinkOn(m.chat) ? 'nyala' : 'mati'}`)
  }
  if (cmd === 'tagall') {
    const mentions = groupMetadata.participants.map(p => p.id)
    return conn.sendMessage(m.chat, {
      text: `📣 *Pengumuman*\n\n${text || 'Halo semua!'}\n\n${mentions.map(j => '@' + j.split('@')[0]).join(' ')}`,
      mentions,
    }, { quoted: m.raw })
  }
  if (cmd === 'antilink') {
    if (!isBotAdmin) return m.reply('Bot harus jadi admin grup dulu.')
    const on = /^(on|nyala|hidup)$/i.test((text || '').trim())
    const off = /^(off|mati)$/i.test((text || '').trim())
    if (!on && !off) return m.reply('Pakai: *.antilink on* atau *.antilink off*')
    const db = loadDb(); db.antilink = db.antilink || {}
    db.antilink[m.chat] = on; saveDb(db)
    return m.reply(`Antilink grup ini ${on ? 'dinyalakan' : 'dimatikan'}.`)
  }
  // kick / promote / demote: target dari mention atau reply
  const target = m.mentionedJid?.[0] || m.quoted?.sender
  if (!target) return m.reply(`Tag atau reply orangnya: *.${cmd} @nomor*`)
  if (!isBotAdmin) return m.reply('Bot harus jadi admin grup dulu.')
  const action = cmd === 'kick' ? 'remove' : cmd
  await conn.groupParticipantsUpdate(m.chat, [target], action)
  return m.reply(cmd === 'kick' ? 'Sudah dikeluarkan dari grup.'
    : cmd === 'promote' ? 'Sudah dijadikan admin grup.' : 'Admin grup sudah dicopot.')
}
handler.help = ['tagall [pesan]', 'infogrup', 'antilink on/off', 'kick @nomor', 'promote @nomor', 'demote @nomor']
handler.tags = ['grup']
handler.command = /^(tagall|infogrup|antilink|kick|promote|demote)$/i
handler.group = true
handler.admin = true
export default handler

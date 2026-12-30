// Manajemen grup AKSPEN — fitur grup warisan yang murni Baileys,
// tanpa API luar. Yang dibuang hanya fitur API luar/mati.
import { downloadMediaMessage } from 'baileys'
import { groupSettings, setGroupSetting, parseTargets, parseOnOff, validClock, topChat } from '../../lib/group.js'

const needBotAdmin = (m, isBotAdmin) => isBotAdmin ? null : m.reply('Bot harus jadi admin grup dulu ya.')

let handler = async (m, { conn, command, text, isAdmin, isBotAdmin, groupMetadata }) => {
  const cmd = command.toLowerCase()
  if (!m.isGroup) return m.reply('Command ini khusus di grup.')
  const s = groupSettings(m.chat)
  const participants = groupMetadata?.participants || []
  const mentionsAll = participants.map(p => p.id)

  if (cmd === 'infogrup' || cmd === 'grupinfo') {
    const admins = participants.filter(p => p.admin)
    const created = groupMetadata.creation ? new Date(groupMetadata.creation * 1000).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-'
    return m.reply(`*Info Grup*\n\nNama: ${groupMetadata.subject}\nMember: ${participants.length}\nAdmin: ${admins.length}\nDibuat: ${created}\nStatus: ${groupMetadata.announce ? '🔒 tertutup (admin saja yang chat)' : '🔓 terbuka'}\n\n*Pengaturan bot*\nWelcome: ${s.welcome ? 'nyala' : 'mati'} · Goodbye: ${s.goodbye ? 'nyala' : 'mati'}\nAntilink: ${s.antilink ? 'nyala' : 'mati'} · Antispam: ${s.antispam ? 'nyala' : 'mati'}\nAuto-acc: ${s.autoacc ? 'nyala' : 'mati'}${s.opentime ? `\nBuka otomatis: ${s.opentime} WIB` : ''}${s.closetime ? `\nTutup otomatis: ${s.closetime} WIB` : ''}${groupMetadata.desc ? `\n\n*Deskripsi*\n${groupMetadata.desc}` : ''}`)
  }
  if (cmd === 'listadmin' || cmd === 'adminlist') {
    const admins = participants.filter(p => p.admin).map(p => p.id)
    return conn.sendMessage(m.chat, { text: `👑 *Admin Grup*\n\n${admins.map(j => '• @' + j.split('@')[0]).join('\n') || '-'}`, mentions: admins }, { quoted: m.raw })
  }
  if (cmd === 'totalchat' || cmd === 'totalpesan') {
    const top = topChat(m.chat)
    if (!top.length) return m.reply('Belum ada data chat tercatat.')
    return conn.sendMessage(m.chat, { text: `💬 *Paling Aktif di Grup*\n\n${top.map(([n, c], i) => `${i + 1}. @${n} — ${c} pesan`).join('\n')}`, mentions: top.map(([n]) => n + '@s.whatsapp.net') }, { quoted: m.raw })
  }
  if (!isAdmin) return m.reply('Khusus admin grup ya.')

  if (cmd === 'linkgrup' || cmd === 'link') {
    if (needBotAdmin(m, isBotAdmin)) return
    return m.reply(`🔗 Link grup:\nhttps://chat.whatsapp.com/${await conn.groupInviteCode(m.chat)}`)
  }
  if (cmd === 'tagall') return conn.sendMessage(m.chat, { text: `📣 *Pengumuman*\n\n${text || 'Halo semua!'}\n\n${mentionsAll.map(j => '@' + j.split('@')[0]).join(' ')}`, mentions: mentionsAll }, { quoted: m.raw })
  if (cmd === 'hidetag') return conn.sendMessage(m.chat, { text: text || '📣', mentions: mentionsAll }, { quoted: m.raw })
  if (cmd === 'tagadmin') {
    const admins = participants.filter(p => p.admin).map(p => p.id)
    return conn.sendMessage(m.chat, { text: `👑 ${text || 'Mohon perhatian admin.'}\n\n${admins.map(j => '@' + j.split('@')[0]).join(' ')}`, mentions: admins }, { quoted: m.raw })
  }
  if (cmd === 'polling' || cmd === 'poll') {
    const [q, ...opts] = (text || '').split('|').map(x => x.trim()).filter(Boolean)
    if (!q || opts.length < 2) return m.reply('Pakai: *.polling Pertanyaan? | Pilihan 1 | Pilihan 2*')
    return conn.sendMessage(m.chat, { poll: { name: q, values: opts.slice(0, 12), selectableCount: 1 } })
  }
  if (cmd === 'del' || cmd === 'delete') {
    if (needBotAdmin(m, isBotAdmin)) return
    if (!m.quoted?.key) return m.reply('Reply pesan yang mau dihapus, lalu *.del*')
    await conn.sendMessage(m.chat, { delete: m.quoted.key }); return
  }
  const toggles = { welcome: 'sambutan member baru', goodbye: 'pesan member keluar', antilink: 'antilink', antispam: 'antispam', autoacc: 'auto-terima permintaan gabung' }
  if (toggles[cmd]) {
    if (['antilink', 'antispam', 'autoacc'].includes(cmd) && needBotAdmin(m, isBotAdmin)) return
    const on = parseOnOff(text)
    if (on === null) return m.reply(`Pakai: *.${cmd} on* atau *.${cmd} off* (sekarang: ${s[cmd] ? 'nyala' : 'mati'})`)
    setGroupSetting(m.chat, { [cmd]: on })
    return m.reply(`${toggles[cmd]} grup ini ${on ? 'dinyalakan' : 'dimatikan'}.`)
  }
  if (cmd === 'setwelcome' || cmd === 'setintro') {
    if (!text) return m.reply('Pakai: *.setwelcome <teks>* — pakai @user dan @group.')
    setGroupSetting(m.chat, { welcomeText: text, welcome: true }); return m.reply('Teks welcome disimpan + dinyalakan.')
  }
  if (cmd === 'setbye' || cmd === 'setgoodbye') {
    if (!text) return m.reply('Pakai: *.setbye <teks>* — pakai @user dan @group.')
    setGroupSetting(m.chat, { goodbyeText: text, goodbye: true }); return m.reply('Teks goodbye disimpan + dinyalakan.')
  }
  if (['open', 'buka', 'close', 'tutup'].includes(cmd)) {
    if (needBotAdmin(m, isBotAdmin)) return
    const open = cmd === 'open' || cmd === 'buka'
    await conn.groupSettingUpdate(m.chat, open ? 'not_announcement' : 'announcement')
    return m.reply(open ? '🔓 Grup dibuka, semua member bisa chat.' : '🔒 Grup ditutup, hanya admin yang bisa chat.')
  }
  if (cmd === 'lockinfo' || cmd === 'unlockinfo') {
    if (needBotAdmin(m, isBotAdmin)) return
    await conn.groupSettingUpdate(m.chat, cmd === 'lockinfo' ? 'locked' : 'unlocked')
    return m.reply(cmd === 'lockinfo' ? 'Info grup dikunci (admin saja edit).' : 'Info grup dibuka (semua member bisa edit).')
  }
  if (cmd === 'opentime' || cmd === 'closetime') {
    const t = (text || '').trim()
    if (/^(off|mati)$/i.test(t)) { setGroupSetting(m.chat, { [cmd]: '' }); return m.reply('Jadwal otomatis dimatikan.') }
    if (!validClock(t)) return m.reply(`Pakai: *.${cmd} 07:00* (WIB) atau *.${cmd} off*`)
    if (needBotAdmin(m, isBotAdmin)) return
    setGroupSetting(m.chat, { [cmd]: t })
    return m.reply(`Grup ${cmd === 'opentime' ? 'dibuka' : 'ditutup'} otomatis tiap ${t} WIB.`)
  }
  if (cmd === 'setname' || cmd === 'setnamagc') {
    if (!text) return m.reply('Pakai: *.setname <nama grup baru>*')
    if (needBotAdmin(m, isBotAdmin)) return
    await conn.groupUpdateSubject(m.chat, text.slice(0, 100)); return m.reply('Nama grup diganti.')
  }
  if (cmd === 'setdesc' || cmd === 'setdeskripsi') {
    if (needBotAdmin(m, isBotAdmin)) return
    await conn.groupUpdateDescription(m.chat, text || ''); return m.reply(text ? 'Deskripsi grup diganti.' : 'Deskripsi grup dikosongkan.')
  }
  if (cmd === 'setpp' || cmd === 'setppgc') {
    if (needBotAdmin(m, isBotAdmin)) return
    const img = m.raw?.message?.imageMessage || m.quoted?.raw?.imageMessage
    if (!img) return m.reply('Kirim/reply gambar dengan caption *.setpp*')
    const source = m.raw?.message?.imageMessage ? m.raw : { key: m.quoted.key, message: m.quoted.raw }
    await conn.updateProfilePicture(m.chat, await downloadMediaMessage(source, 'buffer', {}))
    return m.reply('Foto grup diganti.')
  }
  if (cmd === 'delpp' || cmd === 'delppgc') {
    if (needBotAdmin(m, isBotAdmin)) return
    await conn.removeProfilePicture(m.chat); return m.reply('Foto grup dihapus.')
  }
  if (cmd === 'resetlink' || cmd === 'revoke') {
    if (needBotAdmin(m, isBotAdmin)) return
    return m.reply(`Link lama dicabut. Link baru:\nhttps://chat.whatsapp.com/${await conn.groupRevokeInvite(m.chat)}`)
  }
  if (['acc', 'approve', 'reject'].includes(cmd)) {
    if (needBotAdmin(m, isBotAdmin)) return
    const list = await conn.groupRequestParticipantsList(m.chat).catch(() => [])
    if (!list?.length) return m.reply('Tidak ada permintaan gabung yang menunggu.')
    const jids = list.map(r => r.jid)
    await conn.groupRequestParticipantsUpdate(m.chat, jids, cmd === 'reject' ? 'reject' : 'approve')
    return m.reply(cmd === 'reject' ? `${jids.length} permintaan ditolak.` : `${jids.length} permintaan diterima.`)
  }
  if (['kick', 'add', 'promote', 'demote'].includes(cmd)) {
    if (needBotAdmin(m, isBotAdmin)) return
    const targets = parseTargets(m, text)
    if (!targets.length) return m.reply(`Tag, reply, atau tulis nomornya: *.${cmd} @nomor*`)
    const res = await conn.groupParticipantsUpdate(m.chat, targets, cmd === 'kick' ? 'remove' : cmd)
    const ok = (res || []).filter(r => String(r.status) === '200').length
    const label = { kick: 'dikeluarkan dari grup', add: 'ditambahkan ke grup', promote: 'dijadikan admin', demote: 'dicopot adminnya' }[cmd]
    return m.reply(ok ? `${ok} orang ${label}.` : `Gagal ${label} — cek nomor/privasi WA-nya.`)
  }
}
handler.help = ['infogrup', 'listadmin', 'totalchat', 'tagall [pesan]', 'hidetag [pesan]', 'tagadmin [pesan]', 'polling tanya | a | b', 'welcome on/off', 'setwelcome <teks>', 'goodbye on/off', 'setbye <teks>', 'antilink on/off', 'antispam on/off', 'autoacc on/off', 'acc', 'reject', 'kick @nomor', 'add <nomor>', 'promote @nomor', 'demote @nomor', 'open', 'close', 'opentime HH:MM', 'closetime HH:MM', 'lockinfo', 'unlockinfo', 'setname <nama>', 'setdesc <teks>', 'setpp', 'delpp', 'linkgrup', 'resetlink', 'del']
handler.tags = ['grup']
handler.command = /^(infogrup|grupinfo|listadmin|adminlist|totalchat|totalpesan|linkgrup|link|tagall|hidetag|tagadmin|polling|poll|del|delete|welcome|goodbye|antilink|antispam|autoacc|setwelcome|setintro|setbye|setgoodbye|open|buka|close|tutup|lockinfo|unlockinfo|opentime|closetime|setname|setnamagc|setdesc|setdeskripsi|setpp|setppgc|delpp|delppgc|resetlink|revoke|acc|approve|reject|kick|add|promote|demote)$/i
handler.group = true
export default handler

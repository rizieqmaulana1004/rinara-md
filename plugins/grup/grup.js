// Manajemen grup AKSPEN — fitur grup warisan yang murni Baileys,
// tanpa API luar. Yang dibuang hanya fitur API luar/mati.
import { downloadMediaMessage } from 'baileys'
import { groupSettings, setGroupSetting, parseTargets, parseOnOff, validClock, topChat,
  silentMembers, getVote, startVote, castVote, delVote, voteCounts,
  cleanBadword, DEFAULT_BADWORDS, parseEphemeral, ephemeralLabel, LINK_TYPES } from '../../lib/group.js'
import { card, err, ok as ok2, usage, head, row, bullet, bar } from '../../lib/ui.js'

const needBotAdmin = (m, isBotAdmin) => isBotAdmin ? null : m.reply(err('Grup AKSPEN','Bot harus jadi admin grup dulu ya.'))

let handler = async (m, { conn, command, text, isAdmin, isBotAdmin, groupMetadata }) => {
  const cmd = command.toLowerCase()
  if (!m.isGroup) return m.reply(err('Grup AKSPEN','Command ini khusus di grup.'))
  const s = groupSettings(m.chat)
  const participants = groupMetadata?.participants || []
  const mentionsAll = participants.map(p => p.id)

  if (cmd === 'infogrup' || cmd === 'grupinfo') {
    const admins = participants.filter(p => p.admin)
    const created = groupMetadata.creation ? new Date(groupMetadata.creation * 1000).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-'
    return m.reply(card('Info Grup',[
      `*${groupMetadata.subject}*`,
      row('Member',participants.length),row('Admin',admins.length),row('Dibuat',created),
      row('Status',groupMetadata.announce?'🔒 Tertutup · admin saja chat':'🔓 Terbuka'),
      '', '*Pengaturan Bot*',
      bullet(`Welcome ${s.welcome?'nyala':'mati'} · Goodbye ${s.goodbye?'nyala':'mati'}`),
      bullet(`Antilink ${s.antilink?'nyala':'mati'} · Antispam ${s.antispam?'nyala':'mati'}`),
      bullet(`Antitoxic ${s.antitoxic?'nyala':'mati'} · Mute ${s.mute?'nyala (member diabaikan)':'mati'}`),
      ...(Object.keys(LINK_TYPES).some(t=>s['antilink'+t])
        ?[bullet('Antilink jenis: '+Object.keys(LINK_TYPES).filter(t=>s['antilink'+t]).map(t=>t.toUpperCase()).join(', '))]:[]),
      bullet(`Auto-acc ${s.autoacc?'nyala':'mati'}`),
      ...(s.opentime?[bullet(`Buka otomatis ${s.opentime} WIB`)]:[]),
      ...(s.closetime?[bullet(`Tutup otomatis ${s.closetime} WIB`)]:[]),
      ...(groupMetadata.desc?['','*Deskripsi*',groupMetadata.desc]:[]),
    ].join('\n')))
  }
  if (cmd === 'listadmin' || cmd === 'adminlist') {
    const admins = participants.filter(p => p.admin).map(p => p.id)
    return conn.sendMessage(m.chat, { text: card('Admin Grup', admins.map(j=>bullet('@'+j.split('@')[0])).join('\n')||'Belum ada admin.'), mentions: admins }, { quoted: m.raw })
  }
  if (cmd === 'totalchat' || cmd === 'totalpesan') {
    const top = topChat(m.chat)
    if (!top.length) return m.reply(card('Paling Aktif','Belum ada data chat tercatat.'))
    return conn.sendMessage(m.chat, { text: card('Paling Aktif di Grup', top.map(([n,c],i)=>`*${i+1}.* @${n} — ${c} pesan`).join('\n')), mentions: top.map(([n]) => n + '@s.whatsapp.net') }, { quoted: m.raw })
  }
  // Vote: admin yang membuka (.vote), member ikut memilih.
  if (['upvote', 'downvote', 'checkvote'].includes(cmd)) {
    const vote = cmd === 'checkvote' ? getVote(m.chat) : castVote(m.chat, m.sender, cmd === 'downvote' ? 'down' : 'up')
    if (!vote) return m.reply(card('Vote Grup','Belum ada vote berjalan. Admin bisa mulai pakai `.vote <topik>`.'))
    const c = voteCounts(vote)
    return m.reply(card('Vote Grup',[
      `*${vote.topic}*`, '',
      `👍 Setuju — *${c.up}*`, bar(c.up, c.up + c.down),
      `👎 Tidak — *${c.down}*`, bar(c.down, c.up + c.down), '',
      '_`.upvote` / `.downvote`, satu suara per orang, boleh ganti._',
    ].join('\n')))
  }
  if (cmd === 'getbio') {
    const target = parseTargets(m, text)[0] || m.sender
    if (!target || target.endsWith('@lid')) return m.reply(err('Bio Member','Nomornya belum terbaca (LID), coba tulis nomornya: `.getbio 628xxxxxxxxxx`.'))
    if (typeof conn.fetchStatus !== 'function') return m.reply(err('Bio Member','Fitur bio tidak tersedia di koneksi bot ini.'))
    const res = await conn.fetchStatus(target).catch(() => null)
    const entry = Array.isArray(res) ? res[0] : null
    const bio = typeof entry?.status === 'string' ? entry.status : entry?.status?.status
    if (!bio) return m.reply(card('Bio Member',`@${target.split('@')[0]} tidak memasang bio, atau bionya disembunyikan dari bot.`))
    return conn.sendMessage(m.chat, { text: card('Bio Member',`@${target.split('@')[0]}\n\n${bio}`), mentions: [target] }, { quoted: m.raw })
  }
  if (cmd === 'react') {
    const emoji = (text || '').trim().split(/\s+/)[0]
    if (!m.quoted?.key) return m.reply(usage('Reaksi','.react ❤️','Reply pesan yang mau direaksi dulu.'))
    if (!emoji) return m.reply(usage('Reaksi','.react ❤️','Tulis emojinya sesudah command.'))
    await conn.sendMessage(m.chat, { react: { text: emoji, key: m.quoted.key } })
    return
  }
  if (!isAdmin) return m.reply(err('Grup AKSPEN','Khusus admin grup ya.'))

  if (cmd === 'linkgrup' || cmd === 'link') {
    if (needBotAdmin(m, isBotAdmin)) return
    return m.reply(card('Link Grup',`https://chat.whatsapp.com/${await conn.groupInviteCode(m.chat)}`))
  }
  if (cmd === 'tagall') return conn.sendMessage(m.chat, { text: `${head('📣','Pengumuman')}\n\n${text||'Halo semua!'}\n\n${mentionsAll.map(j=>'@'+j.split('@')[0]).join(' ')}`, mentions: mentionsAll }, { quoted: m.raw })
  if (cmd === 'hidetag') return conn.sendMessage(m.chat, { text: text || '📣', mentions: mentionsAll }, { quoted: m.raw })
  if (cmd === 'tagadmin') {
    const admins = participants.filter(p => p.admin).map(p => p.id)
    return conn.sendMessage(m.chat, { text: `${head('👑','Perhatian Admin')}\n\n${text||'Mohon perhatian admin.'}\n\n${admins.map(j=>'@'+j.split('@')[0]).join(' ')}`, mentions: admins }, { quoted: m.raw })
  }
  if (cmd === 'sider' || cmd === 'silentreader') {
    const silent = silentMembers(participants, s.chatCounts || {}, [conn.user?.id, conn.user?.lid])
    if (!silent.length) return m.reply(card('Silent Reader','Semua member sudah pernah chat di grup ini. 🎉'))
    const shown = silent.slice(0, 30)
    return conn.sendMessage(m.chat, {
      text: card('Silent Reader',[
        `*${silent.length}* dari ${participants.length} member belum pernah chat:`, '',
        ...shown.map(p => bullet('@' + (p.phoneNumber || p.id).split('@')[0])),
        ...(silent.length > shown.length ? ['', `_…dan ${silent.length - shown.length} lainnya._`] : []),
      ].join('\n')),
      mentions: shown.map(p => p.id),
    }, { quoted: m.raw })
  }
  if (cmd === 'vote') {
    if (!text) return m.reply(usage('Vote Grup','.vote <topik>','Member memilih pakai `.upvote` / `.downvote`.'))
    if (getVote(m.chat)) return m.reply(err('Vote Grup','Masih ada vote berjalan. Cek `.checkvote`, atau tutup dulu pakai `.delvote`.'))
    startVote(m.chat, text, m.sender)
    return m.reply(card('Vote Grup',`*${text.slice(0, 200)}*\n\n👍 \`.upvote\` — setuju\n👎 \`.downvote\` — tidak\nHasil: \`.checkvote\``))
  }
  if (cmd === 'delvote') {
    const vote = delVote(m.chat)
    if (!vote) return m.reply(card('Vote Grup','Tidak ada vote berjalan.'))
    const c = voteCounts(vote)
    return m.reply(ok2('Vote Ditutup',`*${vote.topic}*\n👍 Setuju *${c.up}* · 👎 Tidak *${c.down}*`))
  }
  if (cmd === 'totag') {
    if (!m.quoted?.key) return m.reply(usage('Tag Semua','.totag','Reply pesan yang mau diteruskan ke semua member.'))
    const body = m.quoted.text || text
    if (!body) return m.reply(err('Tag Semua','Pesan yang di-reply tidak ada teksnya, tidak bisa diteruskan.'))
    return conn.sendMessage(m.chat, {
      text: `${body}\n\n${mentionsAll.map(j => '@' + j.split('@')[0]).join(' ')}`,
      mentions: mentionsAll,
    }, { quoted: m.raw })
  }
  if (cmd === 'ephemeral' || cmd === 'pesansementara') {
    if (needBotAdmin(m, isBotAdmin)) return
    const seconds = parseEphemeral(text)
    if (seconds === null) return m.reply(usage('Pesan Sementara','.ephemeral 24jam','Pilihan: `24jam`, `7hari`, `90hari`, atau `off`.'))
    if (typeof conn.groupToggleEphemeral !== 'function') return m.reply(err('Pesan Sementara','Fitur pesan sementara tidak tersedia di koneksi bot ini.'))
    await conn.groupToggleEphemeral(m.chat, seconds)
    return m.reply(ok2('Pesan Sementara', seconds
      ? `Pesan baru di grup ini hilang otomatis sesudah ${ephemeralLabel(seconds)}.`
      : 'Pesan sementara dimatikan, pesan tidak hilang otomatis.'))
  }
  if (cmd === 'invite' || cmd === 'undang') {
    if (needBotAdmin(m, isBotAdmin)) return
    // Satu nomor saja per command, biar tidak jadi alat spam undangan.
    const target = parseTargets(m, text)[0]
    if (!target || target.endsWith('@lid')) return m.reply(usage('Undang Member','.invite 628xxxxxxxxxx','Satu nomor saja; link grup dikirim ke nomor itu.'))
    if (participants.some(p => p.id === target || p.phoneNumber === target)) return m.reply(card('Undang Member',`@${target.split('@')[0]} sudah jadi member grup ini.`))
    const code = await conn.groupInviteCode(m.chat)
    await conn.sendMessage(target, {
      text: card('Undangan Grup',`Kamu diundang gabung grup *${groupMetadata.subject}*.\n\nhttps://chat.whatsapp.com/${code}`),
      linkPreview: null,
    })
    return m.reply(ok2('Undang Member',`Link undangan dikirim ke @${target.split('@')[0]}.`))
  }
  if (['addbadword', 'delbadword', 'listbadword'].includes(cmd)) {
    const custom = s.badwords || []
    if (cmd === 'listbadword') {
      return m.reply(card('Kata Terlarang',[
        `Antitoxic: *${s.antitoxic ? 'nyala' : 'mati'}* (\`.antitoxic on/off\`)`,
        `Bawaan bot: *${DEFAULT_BADWORDS.length} kata kasar umum* selalu ikut disaring.`,
        '', '*Custom grup ini*',
        ...(custom.length ? custom.map(w => bullet(w)) : ['_Belum ada. Tambah pakai `.addbadword <kata>`._']),
      ].join('\n')))
    }
    const word = cleanBadword(text)
    if (!word) return m.reply(usage('Kata Terlarang',`.${cmd} <kata>`))
    if (cmd === 'addbadword') {
      if (DEFAULT_BADWORDS.includes(word)) return m.reply(card('Kata Terlarang',`"${word}" sudah termasuk daftar bawaan bot.`))
      if (custom.includes(word)) return m.reply(card('Kata Terlarang',`"${word}" sudah ada di daftar grup ini.`))
      setGroupSetting(m.chat, { badwords: [...custom, word] })
      return m.reply(ok2('Kata Terlarang',`"${word}" ditambahkan.${s.antitoxic ? '' : ' Nyalakan `.antitoxic on` biar disaring.'}`))
    }
    if (!custom.includes(word)) return m.reply(card('Kata Terlarang',`"${word}" tidak ada di daftar custom grup ini${DEFAULT_BADWORDS.includes(word) ? ' (itu kata bawaan bot, tidak bisa dihapus)' : ''}.`))
    setGroupSetting(m.chat, { badwords: custom.filter(w => w !== word) })
    return m.reply(ok2('Kata Terlarang',`"${word}" dihapus dari daftar grup ini.`))
  }
  if (cmd === 'polling' || cmd === 'poll') {
    const [q, ...opts] = (text || '').split('|').map(x => x.trim()).filter(Boolean)
    if (!q || opts.length < 2) return m.reply(usage('Polling','.polling Pertanyaan? | Pilihan 1 | Pilihan 2'))
    return conn.sendMessage(m.chat, { poll: { name: q, values: opts.slice(0, 12), selectableCount: 1 } })
  }
  if (cmd === 'del' || cmd === 'delete') {
    if (needBotAdmin(m, isBotAdmin)) return
    if (!m.quoted?.key) return m.reply(usage('Hapus Pesan','.del','Reply pesan yang mau dihapus dulu.'))
    await conn.sendMessage(m.chat, { delete: m.quoted.key }); return
  }
  const toggles = { welcome: 'sambutan member baru', goodbye: 'pesan member keluar', antilink: 'antilink', antispam: 'antispam', autoacc: 'auto-terima permintaan gabung',
    mute: 'mute (command member diabaikan, admin tetap dilayani)', antitoxic: 'antitoxic (kata kasar dihapus)',
    antilinkgc: 'antilink grup WA', antilinkwa: 'antilink wa.me', antilinktt: 'antilink TikTok',
    antilinkig: 'antilink Instagram', antilinkyt: 'antilink YouTube', antilinkfb: 'antilink Facebook',
    antilinktg: 'antilink Telegram' }
  if (toggles[cmd]) {
    if (cmd !== 'mute' && cmd !== 'welcome' && cmd !== 'goodbye' && needBotAdmin(m, isBotAdmin)) return
    const on = parseOnOff(text)
    if (on === null) return m.reply(usage('Pengaturan Grup',`.${cmd} on / .${cmd} off`,`Sekarang: ${s[cmd]?'nyala':'mati'}.`))
    setGroupSetting(m.chat, { [cmd]: on })
    return m.reply(ok2('Pengaturan Grup',`${toggles[cmd][0].toUpperCase()+toggles[cmd].slice(1)} ${on?'dinyalakan':'dimatikan'}.`))
  }
  if (cmd === 'setwelcome' || cmd === 'setintro') {
    if (!text) return m.reply(usage('Welcome Grup','.setwelcome <teks>','Pakai @user dan @group.'))
    setGroupSetting(m.chat, { welcomeText: text, welcome: true }); return m.reply(ok2('Welcome Grup','Teks disimpan & dinyalakan.'))
  }
  if (cmd === 'setbye' || cmd === 'setgoodbye') {
    if (!text) return m.reply(usage('Goodbye Grup','.setbye <teks>','Pakai @user dan @group.'))
    setGroupSetting(m.chat, { goodbyeText: text, goodbye: true }); return m.reply(ok2('Goodbye Grup','Teks disimpan & dinyalakan.'))
  }
  if (['open', 'buka', 'close', 'tutup'].includes(cmd)) {
    if (needBotAdmin(m, isBotAdmin)) return
    const open = cmd === 'open' || cmd === 'buka'
    await conn.groupSettingUpdate(m.chat, open ? 'not_announcement' : 'announcement')
    return m.reply(ok2(open?'Grup Dibuka':'Grup Ditutup', open?'Semua member bisa chat.':'Hanya admin yang bisa chat.'))
  }
  if (cmd === 'lockinfo' || cmd === 'unlockinfo') {
    if (needBotAdmin(m, isBotAdmin)) return
    await conn.groupSettingUpdate(m.chat, cmd === 'lockinfo' ? 'locked' : 'unlocked')
    return m.reply(ok2('Info Grup',cmd==='lockinfo'?'Dikunci, admin saja yang bisa edit.':'Dibuka, semua member bisa edit.'))
  }
  if (cmd === 'opentime' || cmd === 'closetime') {
    const t = (text || '').trim()
    if (/^(off|mati)$/i.test(t)) { setGroupSetting(m.chat, { [cmd]: '' }); return m.reply(ok2('Jadwal Grup','Jadwal otomatis dimatikan.')) }
    if (!validClock(t)) return m.reply(usage('Jadwal Grup',`.${cmd} 07:00`,`Atau \`.${cmd} off\` buat mematikan.`))
    if (needBotAdmin(m, isBotAdmin)) return
    setGroupSetting(m.chat, { [cmd]: t })
    return m.reply(ok2('Jadwal Grup',`Grup ${cmd==='opentime'?'dibuka':'ditutup'} otomatis tiap ${t} WIB.`))
  }
  if (cmd === 'setname' || cmd === 'setnamagc') {
    if (!text) return m.reply(usage('Nama Grup','.setname <nama grup baru>'))
    if (needBotAdmin(m, isBotAdmin)) return
    await conn.groupUpdateSubject(m.chat, text.slice(0, 100)); return m.reply(ok2('Nama Grup','Nama grup diganti.'))
  }
  if (cmd === 'setdesc' || cmd === 'setdeskripsi') {
    if (needBotAdmin(m, isBotAdmin)) return
    await conn.groupUpdateDescription(m.chat, text || ''); return m.reply(ok2('Deskripsi Grup',text?'Deskripsi grup diganti.':'Deskripsi grup dikosongkan.'))
  }
  if (cmd === 'setpp' || cmd === 'setppgc') {
    if (needBotAdmin(m, isBotAdmin)) return
    const img = m.raw?.message?.imageMessage || m.quoted?.raw?.imageMessage
    if (!img) return m.reply(usage('Foto Grup','.setpp','Kirim atau reply gambar dengan caption itu.'))
    const source = m.raw?.message?.imageMessage ? m.raw : { key: m.quoted.key, message: m.quoted.raw }
    await conn.updateProfilePicture(m.chat, await downloadMediaMessage(source, 'buffer', {}))
    return m.reply(ok2('Foto Grup','Foto grup diganti.'))
  }
  if (cmd === 'delpp' || cmd === 'delppgc') {
    if (needBotAdmin(m, isBotAdmin)) return
    await conn.removeProfilePicture(m.chat); return m.reply(ok2('Foto Grup','Foto grup dihapus.'))
  }
  if (cmd === 'resetlink' || cmd === 'revoke') {
    if (needBotAdmin(m, isBotAdmin)) return
    return m.reply(card('Link Grup Baru',`Link lama dicabut.\nhttps://chat.whatsapp.com/${await conn.groupRevokeInvite(m.chat)}`))
  }
  if (['acc', 'approve', 'reject'].includes(cmd)) {
    if (needBotAdmin(m, isBotAdmin)) return
    const list = await conn.groupRequestParticipantsList(m.chat).catch(() => [])
    if (!list?.length) return m.reply(card('Permintaan Gabung','Tidak ada permintaan yang menunggu.'))
    const jids = list.map(r => r.jid)
    await conn.groupRequestParticipantsUpdate(m.chat, jids, cmd === 'reject' ? 'reject' : 'approve')
    return m.reply(ok2('Permintaan Gabung',`${jids.length} permintaan ${cmd==='reject'?'ditolak':'diterima'}.`))
  }
  if (['kick', 'add', 'promote', 'demote'].includes(cmd)) {
    if (needBotAdmin(m, isBotAdmin)) return
    const targets = parseTargets(m, text)
    if (!targets.length) return m.reply(usage('Member Grup',`.${cmd} @nomor`,'Tag, reply, atau tulis nomornya.'))
    const res = await conn.groupParticipantsUpdate(m.chat, targets, cmd === 'kick' ? 'remove' : cmd)
    const ok = (res || []).filter(r => String(r.status) === '200').length
    const label = { kick: 'dikeluarkan dari grup', add: 'ditambahkan ke grup', promote: 'dijadikan admin', demote: 'dicopot adminnya' }[cmd]
    return m.reply(ok ? ok2('Member Grup',`${ok} orang ${label}.`) : err('Member Grup',`Gagal ${label}. Cek nomor/privasi WA-nya.`))
  }
}
handler.help = ['infogrup', 'listadmin', 'totalchat', 'tagall [pesan]', 'hidetag [pesan]', 'tagadmin [pesan]', 'totag (reply)', 'polling tanya | a | b', 'vote <topik>', 'upvote', 'downvote', 'checkvote', 'delvote', 'sider', 'getbio @nomor', 'react <emoji> (reply)', 'invite <nomor>', 'mute on/off', 'welcome on/off', 'setwelcome <teks>', 'goodbye on/off', 'setbye <teks>', 'antilink on/off', 'antilinkgc/wa/tt/ig/yt/fb/tg on/off', 'antispam on/off', 'antitoxic on/off', 'addbadword <kata>', 'delbadword <kata>', 'listbadword', 'ephemeral 24jam/7hari/90hari/off', 'autoacc on/off', 'acc', 'reject', 'kick @nomor', 'add <nomor>', 'promote @nomor', 'demote @nomor', 'open', 'close', 'opentime HH:MM', 'closetime HH:MM', 'lockinfo', 'unlockinfo', 'setname <nama>', 'setdesc <teks>', 'setpp', 'delpp', 'linkgrup', 'resetlink', 'del']
handler.tags = ['grup']
handler.command = /^(infogrup|grupinfo|listadmin|adminlist|totalchat|totalpesan|linkgrup|link|tagall|hidetag|tagadmin|totag|polling|poll|del|delete|welcome|goodbye|antilink|antilinkgc|antilinkwa|antilinktt|antilinkig|antilinkyt|antilinkfb|antilinktg|antispam|antitoxic|addbadword|delbadword|listbadword|autoacc|mute|sider|silentreader|vote|upvote|downvote|checkvote|delvote|ephemeral|pesansementara|getbio|react|invite|undang|setwelcome|setintro|setbye|setgoodbye|open|buka|close|tutup|lockinfo|unlockinfo|opentime|closetime|setname|setnamagc|setdesc|setdeskripsi|setpp|setppgc|delpp|delppgc|resetlink|revoke|acc|approve|reject|kick|add|promote|demote)$/i
handler.group = true
export default handler

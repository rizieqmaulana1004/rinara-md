// Plugin RPG/economy/store/anonymous Rinara-MD. Logic di lib/rpg.js,
// di sini cuma routing command + tampilan kartu lib/ui.js.
// Koin = mata uang game saja. Store = katalog admin, bot tidak
// memproses pembayaran. Menfess hanya chat pribadi, target eksplisit.
import { card, err, ok, usage, panel, cmdLine, row, bullet, bar } from '../../lib/ui.js'
import { loadDb, saveDb } from '../../lib/premium.js'
import {
  ITEMS, ensureRpg, getUser, titleFor, xpNeed, inventoryValue,
  claimDaily, doWork, doGather, doAdventure, healUser, buyItem, sellItem,
  transferCoins, leaderboard, questState, claimQuests,
  checkMenfess, recordMenfess, blockAnon, unblockAnon, setAnonOptOut,
  listStore, addStore, delStore, fmtCoins, maskNum, normalizeNum,
} from '../../lib/rpg.js'

const ALIAS = {
  balance: 'bal', work: 'kerja', hunt: 'berburu', fish: 'mancing', mine: 'nambang',
  inventory: 'inv', shop: 'toko', buy: 'beli', sell: 'jual', transfer: 'tf',
  kirimkoin: 'tf', leaderboard: 'toprpg', lb: 'toprpg', sembuh: 'heal',
  adventure: 'adv', petualangan: 'adv', anon: 'menfess',
}
const lootText = loot => loot.map(l => `${ITEMS[l.id].icon} ${ITEMS[l.id].name} ×${l.qty}`).join('\n')
const levelText = r => r.levels ? `\n🎉 Naik level ke *${r.user.level}*!` : ''

function helpCard() {
  return panel('🎮', 'RPG Rinara', [
    cmdLine('.rpg', 'profil RPG'), cmdLine('.bal', 'saldo koin game'),
    cmdLine('.daily', 'hadiah harian + streak'), cmdLine('.kerja', 'cari koin & XP'),
    cmdLine('.berburu .mancing .nambang', 'kumpul item'),
    cmdLine('.adv', 'petualangan'), cmdLine('.quest', 'quest harian (.quest klaim)'),
    cmdLine('.inv', 'tas item'), cmdLine('.toko', 'toko item RPG'),
    cmdLine('.beli <item> <jml>', 'beli item'), cmdLine('.jual <item> <jml|all>', 'jual item'),
    cmdLine('.tf @user <jml>', 'transfer koin game'), cmdLine('.heal [item]', 'pulihkan HP'),
    cmdLine('.toprpg', 'papan peringkat'),
    cmdLine('.menfess 628xx|pesan', 'pesan anonim (chat pribadi)'),
    cmdLine('.anonblock / .anonstop', 'blokir / berhenti terima anonim'),
    cmdLine('.store', 'katalog store admin'),
  ])
}
function profileCard(u, sender) {
  return card('Profil RPG', [
    row('Pemain', u.name || maskNum(sender)),
    row('Gelar', `${titleFor(u.level)} · Lv.${u.level}`),
    `▸ XP — ${bar(u.xp, xpNeed(u.level))} *${u.xp}/${xpNeed(u.level)}*`,
    `▸ HP — ${bar(u.hp, u.maxHp)} *${u.hp}/${u.maxHp}*`,
    row('Koin game', `🪙 ${fmtCoins(u.coins)}`),
    row('Nilai tas', `🪙 ${fmtCoins(inventoryValue(u))}`),
    row('Streak daily', `${u.daily.streak} hari`),
    row('Aktivitas', `kerja ${u.stats.kerja} · buru ${u.stats.berburu} · mancing ${u.stats.mancing} · tambang ${u.stats.nambang} · adv ${u.stats.petualangan}`),
  ].join('\n'), '🎮')
}

// Target transfer: mention > reply > nomor di teks. Jumlah = angka
// terakhir yang bukan nomor target.
function parseTransfer(m, text) {
  const tokens = String(text || '').trim().split(/\s+/).filter(Boolean)
  let target = m.mentionedJid?.[0] || m.quoted?.sender || ''
  const nums = tokens.filter(t => /^\d+$/.test(t.replace(/[+\-]/g, '')))
  if (!target) {
    const long = nums.find(t => normalizeNum(t).length >= 10)
    if (long) target = long
  }
  const amountTok = [...nums].reverse().find(t => normalizeNum(t) !== normalizeNum(target) || t.length < 10)
  return { target, amount: amountTok ? parseInt(amountTok, 10) : NaN }
}
function parseItemQty(text) {
  const tokens = String(text || '').trim().split(/\s+/).filter(Boolean)
  const last = tokens[tokens.length - 1]?.toLowerCase()
  if (last === 'all' || last === 'semua') return { item: tokens.slice(0, -1).join(' '), qty: 'all' }
  if (/^\d+$/.test(last || '')) return { item: tokens.slice(0, -1).join(' '), qty: parseInt(last, 10) }
  return { item: tokens.join(' '), qty: 1 }
}
function parseMenfess(text) {
  const raw = String(text || '').trim()
  if (raw.includes('|')) {
    const [target, ...rest] = raw.split('|')
    return { target: target.trim(), message: rest.join('|').trim() }
  }
  const [target, ...rest] = raw.split(/\s+/)
  return { target: target || '', message: rest.join(' ') }
}

let handler = async (m, ctx = {}) => {
  const { conn, isOwner, isAdmin } = ctx
  const command = ALIAS[String(ctx.command || '').toLowerCase()] || String(ctx.command || '').toLowerCase()
  const text = String(ctx.text || '').trim()
  const injected = !!ctx.db
  const db = ctx.db || loadDb()
  ensureRpg(db)
  const before = JSON.stringify(db.rpg)
  const opts = { now: ctx.now, rng: ctx.rng, name: m.raw?.pushName }
  const done = async reply => {
    // Simpan hanya kalau slice rpg berubah; field db lain utuh.
    if (!injected && JSON.stringify(db.rpg) !== before) saveDb(db)
    return m.reply(reply)
  }
  const failReply = r => done(err('RPG Rinara', r.message))

  if (command === 'rpg') {
    if (/^(help|menu|bantuan)$/i.test(text)) return done(helpCard())
    return done(profileCard(getUser(db, m.sender, opts), m.sender))
  }
  if (command === 'bal') {
    const u = getUser(db, m.sender, opts)
    return done(card('Saldo Koin Game', [
      row('Koin', `🪙 ${fmtCoins(u.coins)}`),
      row('Nilai tas', `🪙 ${fmtCoins(inventoryValue(u))}`),
      '_Koin hanya mata uang game, tidak bisa ditukar uang asli._',
    ].join('\n'), '🪙'))
  }
  if (command === 'daily') {
    const r = claimDaily(db, m.sender, opts)
    return r.ok ? done(ok('Daily Diambil',
      `🪙 +${fmtCoins(r.coins)} koin · +${r.xp} XP\nStreak *${r.streak} hari*${levelText(r)}`)) : failReply(r)
  }
  if (command === 'kerja') {
    const r = doWork(db, m.sender, opts)
    return r.ok ? done(ok('Kerja Selesai',
      `Kamu ${r.job}.\n🪙 +${fmtCoins(r.coins)} koin · +${r.xp} XP · HP ${r.user.hp}/${r.user.maxHp}${levelText(r)}`)) : failReply(r)
  }
  if (['berburu', 'mancing', 'nambang'].includes(command)) {
    const r = doGather(db, m.sender, command, opts)
    const title = { berburu: 'Hasil Berburu', mancing: 'Hasil Mancing', nambang: 'Hasil Nambang' }[command]
    return r.ok ? done(ok(title,
      `${lootText(r.loot)}\n🪙 +${fmtCoins(r.coins)} koin · +${r.xp} XP · HP ${r.user.hp}/${r.user.maxHp}${levelText(r)}`)) : failReply(r)
  }
  if (command === 'adv') {
    const r = doAdventure(db, m.sender, opts)
    return r.ok ? done(ok('Petualangan',
      `Kamu ${r.event}.\n${lootText(r.loot)}\n🪙 +${fmtCoins(r.coins)} koin · +${r.xp} XP · HP -${r.hpLoss} (${r.user.hp}/${r.user.maxHp})${levelText(r)}`)) : failReply(r)
  }
  if (command === 'heal') {
    const r = healUser(db, m.sender, text, opts)
    if (!r.ok) return failReply(r)
    const how = r.used ? `pakai ${ITEMS[r.used].icon} ${ITEMS[r.used].name}` : `berobat 🪙 ${fmtCoins(r.cost)} koin`
    return done(ok('HP Pulih', `+${r.healed} HP (${how})\nHP sekarang *${r.user.hp}/${r.user.maxHp}*`))
  }
  if (command === 'inv') {
    const u = getUser(db, m.sender, opts)
    const rows = Object.entries(u.inventory)
      .map(([id, q]) => bullet(`${ITEMS[id].icon} *${ITEMS[id].name}* ×${q} — jual 🪙 ${fmtCoins(ITEMS[id].sell)}/pcs`))
    return done(card('Tas Item', rows.length ? rows.join('\n') : 'Tas kosong. Mulai dari `.berburu`, `.mancing`, atau `.nambang`.', '🎒'))
  }
  if (command === 'toko') {
    const rows = Object.entries(ITEMS).filter(([, v]) => v.buy)
      .map(([id, v]) => bullet(`\`${id}\` ${v.icon} *${v.name}* — beli 🪙 ${fmtCoins(v.buy)} · jual 🪙 ${fmtCoins(v.sell)}\n   _${v.desc}_`))
    return done(card('Toko RPG', [...rows, '', 'Beli: `.beli potion 2`'].join('\n'), '🏪'))
  }
  if (command === 'beli' || command === 'jual') {
    const { item, qty } = parseItemQty(text)
    if (!item) return done(usage(command === 'beli' ? 'Beli Item' : 'Jual Item',
      command === 'beli' ? '.beli potion 2' : '.jual ikan 3', 'Lihat item di `.toko` / `.inv`.'))
    const r = command === 'beli'
      ? buyItem(db, m.sender, item, qty === 'all' ? NaN : qty, opts)
      : sellItem(db, m.sender, item, qty, opts)
    return r.ok ? done(ok(command === 'beli' ? 'Berhasil Dibeli' : 'Berhasil Dijual',
      `${r.item.icon} *${r.item.name}* ×${r.qty}\n🪙 ${command === 'beli' ? '-' : '+'}${fmtCoins(r.total)} koin · sisa 🪙 ${fmtCoins(r.user.coins)}`)) : failReply(r)
  }
  if (command === 'tf') {
    const { target, amount } = parseTransfer(m, text)
    if (!target || !Number.isInteger(amount)) {
      return done(usage('Transfer Koin Game', '.tf @user 100', 'Bisa juga `.tf 6281234567890 100` atau reply pesan target.'))
    }
    const r = transferCoins(db, m.sender, target, amount, opts)
    return r.ok ? done(ok('Transfer Terkirim',
      `🪙 ${fmtCoins(r.amount)} koin ke *${r.receiver.name || maskNum(r.to)}*\nSisa koinmu 🪙 ${fmtCoins(r.user.coins)}`)) : failReply(r)
  }
  if (command === 'toprpg') {
    const rows = leaderboard(db, 10)
    return done(card('Papan Peringkat RPG', rows.length
      ? rows.map((r, i) => bullet(`*${i + 1}.* ${r.name || r.masked} — Lv.${r.level} · 🪙 ${fmtCoins(r.coins)}`)).join('\n')
      : 'Belum ada pemain. Ketik `.rpg` buat mulai.', '🏆'))
  }
  if (command === 'quest') {
    if (/^(klaim|claim)$/i.test(text)) {
      const r = claimQuests(db, m.sender, opts)
      return r.ok ? done(ok('Quest Diklaim',
        `${r.claimed.map(q => bullet(q.name)).join('\n')}\n🪙 +${fmtCoins(r.coins)} koin · +${r.xp} XP${levelText(r)}`)) : failReply(r)
    }
    const { rows } = questState(db, m.sender, opts)
    return done(card('Quest Harian', [
      ...rows.map(q => bullet(`${q.claimed ? '☑' : q.done ? '✅' : '☐'} ${q.name} — *${q.progress}/${q.target}* · 🪙 ${q.coins}`)),
      '', 'Klaim yang selesai: `.quest klaim`',
    ].join('\n'), '📜'))
  }
  if (command === 'menfess') {
    if (m.isGroup) return done(err('Menfess', 'Menfess hanya lewat chat pribadi bot ya, biar target tidak ketahuan grup.'))
    const { target, message } = parseMenfess(text)
    if (!target || !message) return done(usage('Menfess Anonim', '.menfess 6281234567890|isi pesan',
      'Pengirim tidak ditampilkan ke penerima. Tanpa link, ada batas kirim.'))
    const botNum = normalizeNum(conn?.user?.id || '')
    if (botNum && normalizeNum(target) === botNum) return done(err('Menfess', 'Tidak bisa menfess ke nomor bot.'))
    const check = checkMenfess(db, m.sender, target, message, opts)
    if (!check.ok) return failReply(check)
    if (!conn?.sendMessage) return done(err('Menfess', 'Koneksi bot belum siap, coba lagi sebentar.'))
    try {
      await conn.sendMessage(check.to + '@s.whatsapp.net', {
        text: card('Menfess Anonim', [
          check.message, '',
          '_Pengirim tidak ditampilkan. Balas lewat `.menfess` kalau tahu nomornya._',
          '_Tidak mau terima lagi? `.anonblock` blokir pengirim terakhir, `.anonstop` berhenti menerima._',
        ].join('\n'), '💌'),
      })
    } catch {
      return done(err('Menfess', 'Gagal terkirim, nomor target mungkin tidak terdaftar di WhatsApp.'))
    }
    recordMenfess(db, m.sender, check.to, opts)
    return done(ok('Menfess Terkirim', `Sampai ke *${maskNum(check.to)}* tanpa nama pengirim.`))
  }
  if (command === 'anonblock' || command === 'anonunblock') {
    const target = m.mentionedJid?.[0] || text.split(/\s+/)[0] || ''
    const r = command === 'anonblock'
      ? blockAnon(db, m.sender, target, opts) : unblockAnon(db, m.sender, target, opts)
    if (!r.ok) return failReply(r)
    return done(ok(command === 'anonblock' ? 'Pengirim Anonim Diblokir' : 'Blokir Dibuka',
      command === 'anonblock'
        ? `Pengirim ${r.explicit ? 'nomor itu' : 'terakhir'} tidak bisa menfess ke kamu lagi. Total terblokir: ${r.blockedCount}.`
        : `Blokir dibuka. Total terblokir: ${r.blockedCount}.`))
  }
  if (command === 'anonstop' || command === 'anonstart') {
    const r = setAnonOptOut(db, m.sender, command === 'anonstop', opts)
    return done(ok(r.optOut ? 'Menfess Dimatikan' : 'Menfess Dinyalakan',
      r.optOut ? 'Kamu tidak akan menerima pesan anonim. Nyalakan lagi: `.anonstart`'
        : 'Kamu bisa menerima pesan anonim lagi. Matikan: `.anonstop`'))
  }
  if (command === 'store' || command === 'addstore' || command === 'delstore') {
    const sub = command === 'store' ? text.split(/\s+/)[0]?.toLowerCase() : command
    const rest = command === 'store' ? text.slice(sub?.length || 0).trim() : text
    if (sub === 'addstore' || sub === 'add' || sub === 'delstore' || sub === 'del') {
      if (!isOwner && !isAdmin) return done(err('Store', 'Kelola store khusus owner/admin ya. Member bisa lihat pakai `.store`.'))
      if (sub === 'addstore' || sub === 'add') {
        const [name, price, ...desc] = rest.split('|').map(s => s.trim())
        const r = addStore(db, { name, price, desc: desc.join('|'), by: m.sender }, opts)
        return r.ok ? done(ok('Store Ditambah', `*${r.item.name}* — ${r.item.price}${r.item.desc ? `\n_${r.item.desc}_` : ''}`)) : failReply(r)
      }
      const r = delStore(db, rest, opts)
      return r.ok ? done(ok('Store Dihapus', `*${r.item.name}* sudah dihapus dari katalog.`)) : failReply(r)
    }
    const rows = listStore(db)
    return done(card('Store Rinara', rows.length
      ? [...rows.map(i => bullet(`*${i.id}. ${i.name}* — ${i.price}${i.desc ? `\n   _${i.desc}_` : ''}`)),
        '', '_Katalog saja: transaksi langsung ke admin, bot tidak memproses pembayaran._'].join('\n')
      : 'Store masih kosong. Admin bisa isi pakai `.addstore Nama|Harga|Deskripsi`.', '🛍️'))
  }
  return done(helpCard())
}
handler.help = ['rpg', 'bal', 'daily', 'kerja', 'berburu', 'mancing', 'nambang', 'adv',
  'quest', 'inv', 'toko', 'beli <item> <jml>', 'jual <item> <jml|all>', 'tf @user <jml>',
  'heal [item]', 'toprpg', 'menfess 628xx|pesan', 'anonblock', 'anonstop', 'store']
handler.tags = ['rpg']
handler.command = /^(rpg|bal|balance|daily|kerja|work|berburu|hunt|mancing|fish|nambang|mine|inv|inventory|toko|shop|beli|buy|jual|sell|tf|transfer|kirimkoin|toprpg|leaderboard|lb|heal|sembuh|adv|adventure|petualangan|quest|menfess|anon|anonblock|anonunblock|anonstop|anonstart|store|addstore|delstore)$/i
export default handler

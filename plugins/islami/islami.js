// Islami + utilitas lokal (referensi PREM18): asmaul husna, dzikir
// counter sesi, doa harian, ayat kursi, niat/bacaan sholat, hijriah,
// tanggal/jam WIB, runtime, owner/kontak, rules/faq AKSPEN, kiblat.
// Semua lokal dari lib/islami.js — tanpa API luar/dependency.
// Jadwal sholat TIDAK dikarang: dijelaskan belum tersedia.
// Sertifikat sengaja tidak dibuat.
import {
  ASMAUL_HUSNA, searchAsmaul, randomAsmaul,
  DZIKIR_PRESET, dzikirStore, DOA, findDoa, AYAT_KURSI, NIAT, BACAAN,
  formatTanggalWIB, formatJam, hijriah, parseTanggalInput,
  parseKoordinat, qibla, runtimeInfo, ownerContacts,
  RULES_AKSPEN, findFaq,
} from '../../lib/islami.js'
import { card, panel, cmd, cmdLine, row, bullet, head, footer, usage, bar, note } from '../../lib/ui.js'

const asmaulLine = (a) => `${a.no}. *${a.nama}* ${a.arab} — ${a.arti}`
const asmaulCard = (a) => card('Asmaul Husna', [
  `*${a.no}. ${a.nama}*`,
  a.arab,
  row('Arti', a.arti),
  '',
  note('Daftar populer; urutan/riwayat bisa berbeda.'),
].join('\n'), '🕌')

async function asmaul(m, text) {
  const q = (text || '').trim()
  if (!q || /^daftar$/i.test(q)) {
    // 99 nama dipecah 3 pesan biar tidak kepanjangan di satu bubble.
    for (let i = 0; i < ASMAUL_HUSNA.length; i += 33) {
      const chunk = ASMAUL_HUSNA.slice(i, i + 33)
      await m.reply(card(`Asmaul Husna ${chunk[0].no}–${chunk.at(-1).no}`,
        chunk.map(asmaulLine).join('\n'), '🕌'))
    }
    return m.reply(card('Asmaul Husna', [
      'Cari: `.asmaulhusna rahman` atau `.asmaulhusna 1`',
      'Acak: `.asmaulhusna acak`',
    ].join('\n'), '🕌'))
  }
  if (/^(acak|random)$/i.test(q)) return m.reply(asmaulCard(randomAsmaul()))
  const hits = searchAsmaul(q)
  if (!hits.length) return m.reply(usage('Asmaul Husna', '.asmaulhusna rahman',
    `Tidak ketemu “${q}”. Coba nama/arti lain, nomor 1–99, atau \`.asmaulhusna daftar\`.`))
  if (hits.length === 1) return m.reply(asmaulCard(hits[0]))
  return m.reply(card('Asmaul Husna', hits.slice(0, 15).map(asmaulLine).join('\n') +
    (hits.length > 15 ? `\n…dan ${hits.length - 15} lagi, persempit kata kuncinya.` : ''), '🕌'))
}

function dzikirStatus(s) {
  const pct = Math.min(100, Math.round(s.count / s.target * 100))
  return card('Dzikir', [
    row('Lafaz', s.lafaz),
    row('Hitungan', `${s.count}/${s.target} (${pct}%)`),
    bar(s.count, s.target),
    '',
    s.count >= s.target
      ? '✓ Target tercapai. `.dzikir selesai` buat ringkasan, atau lanjut `+` saja.'
      : 'Ketik `.dzikir +` tiap hitungan (atau `.dzikir + 10`).',
    '`.dzikir reset` hapus sesi · sesi hilang kalau bot restart.',
  ].join('\n'), '📿')
}

async function dzikir(m, text) {
  const key = m.sender || m.chat || 'anon'
  const q = (text || '').trim()
  const s = dzikirStore.get(key)
  if (!q) {
    if (s) return m.reply(dzikirStatus(s))
    return m.reply(panel('📿', 'Dzikir', [
      cmdLine('.dzikir subhanallah', 'mulai, target 33'),
      cmdLine('.dzikir alhamdulillah 100', 'target sendiri'),
      cmdLine('.dzikir +', 'tambah 1 (bisa `.dzikir + 10`)'),
      cmdLine('.dzikir status | selesai | reset'),
      '',
      '│ Lafaz: ' + Object.keys(DZIKIR_PRESET).join(', '),
      '│ Atau lafaz bebas: `.dzikir Ya Latif 100`',
    ]))
  }
  const lower = q.toLowerCase()
  if (lower === 'status') return m.reply(s ? dzikirStatus(s)
    : usage('Dzikir', '.dzikir subhanallah', 'Belum ada sesi dzikir. Mulai dulu ya.'))
  if (lower === 'reset' || lower === 'hapus') {
    dzikirStore.reset(key)
    return m.reply(card('Dzikir', 'Sesi dzikir dihapus. Mulai lagi: `.dzikir subhanallah`', '📿'))
  }
  if (lower === 'selesai') {
    if (!s) return m.reply(usage('Dzikir', '.dzikir subhanallah', 'Belum ada sesi dzikir.'))
    dzikirStore.reset(key)
    return m.reply(card('Dzikir Selesai', [
      row('Lafaz', s.lafaz), row('Total', `${s.count} dari target ${s.target}`),
      '', 'Semoga diterima. 🤲',
    ].join('\n'), '📿'))
  }
  const plus = q.match(/^(?:\+|tambah)(?:\s+(\d+))?$/i)
  if (plus) {
    if (!s) return m.reply(usage('Dzikir', '.dzikir subhanallah', 'Belum ada sesi. Mulai dulu, baru `+`.'))
    const next = dzikirStore.add(key, plus[1] ? Number(plus[1]) : 1)
    if (!next) return m.reply(usage('Dzikir', '.dzikir + 10', 'Tambahan harus 1–1000.'))
    return m.reply(dzikirStatus(next))
  }
  // Mulai sesi: "<lafaz> [target]" — angka terakhir (kalau ada) = target.
  const mTarget = q.match(/^(.*?)(?:\s+(\d+))?$/)
  const labelRaw = mTarget[1].trim()
  const target = mTarget[2] ? Number(mTarget[2]) : 33
  const presetKey = labelRaw.toLowerCase().replace(/[^a-z]/g, '')
  const lafaz = DZIKIR_PRESET[presetKey] || labelRaw
  const started = dzikirStore.start(key, lafaz, target)
  if (!started) return m.reply(usage('Dzikir', '.dzikir subhanallah 33', 'Target harus 1–10000.'))
  return m.reply(dzikirStatus(started))
}

async function doa(m, text) {
  const q = (text || '').trim()
  if (!q || /^daftar$/i.test(q)) {
    return m.reply(panel('🤲', 'Doa Harian', [
      ...DOA.map(d => cmdLine(`.doa ${d.key}`, d.judul)),
      cmdLine('.doa acak', 'satu doa acak'),
    ]))
  }
  const d = findDoa(q)
  if (!d) return m.reply(usage('Doa Harian', '.doa makan',
    `Doa “${q}” belum ada. Lihat daftar: \`.doa\``))
  return m.reply(`${head('🤲', `Doa ${d.judul}`, 'transliterasi + arti')}\n\n_${d.latin}_\n\n${d.arti}${footer('Doa lain: `.doa` · acak: `.doa acak`')}`)
}

const bacaanCard = (b) =>
  `${head('🕌', b.judul, 'bacaan sholat ringkas')}\n\n_${b.latin}_\n\n${b.arti}${footer('Bacaan lain: `.bacaan` · variasi riwayat/mazhab bisa berbeda')}`

async function handler(m, { conn, command, text, isOwner } = {}) {
  const cmdName = String(command || '').toLowerCase()
  const q = (text || '').trim()

  if (cmdName === 'islami') {
    return m.reply([
      card('Islami & Utilitas', 'Semua lokal, tanpa API luar. Ketik command-nya:', '🕌'),
      panel('🕌', 'Islami', [
        cmdLine('.asmaulhusna', 'daftar 99 · cari · acak'),
        cmdLine('.dzikir subhanallah', 'counter dzikir sesi'),
        cmdLine('.doa', 'doa harian lokal'),
        cmdLine('.ayatkursi', 'QS Al-Baqarah: 255'),
        cmdLine('.niatsholat subuh', 'niat sholat'),
        cmdLine('.bacaan', 'bacaan sholat ringkas'),
        cmdLine('.hijriah', 'tanggal hijriah hari ini'),
        cmdLine('.kiblat -6.2 106.8', 'arah kiblat dari koordinat'),
        cmdLine('.jadwalsholat', 'status jadwal sholat'),
      ]),
      panel('🧰', 'Utilitas', [
        cmdLine('.tanggal', 'tanggal + jam WIB'),
        cmdLine('.runtime', 'uptime & info bot'),
        cmdLine('.owner', 'kontak owner'),
        cmdLine('.rules', 'aturan AKSPEN'),
        cmdLine('.faq', 'tanya-jawab AKSPEN'),
      ]),
    ].join('\n\n'))
  }

  if (['asmaulhusna', 'asmaul', 'husna'].includes(cmdName)) return asmaul(m, q)
  if (cmdName === 'dzikir' || cmdName === 'zikir') return dzikir(m, q)
  if (cmdName === 'doa') return doa(m, q)

  if (cmdName === 'ayatkursi') {
    return m.reply(`${head('🕌', 'Ayat Kursi', 'QS Al-Baqarah: 255')}\n\n${AYAT_KURSI.arab}\n\n_${AYAT_KURSI.latin}_\n\n*Artinya:*\n${AYAT_KURSI.arti}${footer('Transliterasi bantuan baca; untuk hafalan rujuk mushaf')}`)
  }

  if (cmdName === 'niatsholat' || cmdName === 'niat') {
    const key = q.toLowerCase().replace(/[^a-z]/g, '')
    const n = NIAT[key]
    if (!n) return m.reply(panel('🕌', 'Niat Sholat', [
      ...Object.keys(NIAT).map(k => cmdLine(`.niatsholat ${k}`, NIAT[k].judul.replace('Niat Sholat ', ''))),
      '', '│ _Niat tempatnya di hati; lafaz ini bantuan mengingat._',
    ]))
    return m.reply(`${head('🕌', n.judul, 'niat dalam hati, lafaz bantuan')}\n\n_${n.latin}_\n\n${n.arti}${footer('Niat lain: `.niatsholat`')}`)
  }

  if (cmdName === 'bacaansholat' || cmdName === 'bacaan') {
    const key = q.toLowerCase().replace(/[^a-z]/g, '')
    const b = BACAAN[key]
    if (!b) return m.reply(panel('🕌', 'Bacaan Sholat', [
      ...Object.keys(BACAAN).map(k => cmdLine(`.bacaan ${k}`, BACAAN[k].judul)),
    ]))
    return m.reply(bacaanCard(b))
  }

  if (cmdName === 'hijriah' || cmdName === 'hijri') {
    let date = new Date()
    if (q) {
      date = parseTanggalInput(q)
      if (!date) return m.reply(usage('Hijriah', '.hijriah 2026-03-20', 'Format tanggal YYYY-MM-DD, atau kosongkan untuk hari ini.'))
    }
    const h = hijriah(date)
    return m.reply(card('Tanggal Hijriah', [
      row('Masehi', formatTanggalWIB(date)),
      row('Hijriah', h.text),
      '',
      note('Kalender islamic bawaan sistem (Intl), lokal tanpa API. Bisa beda 1 hari dari penetapan resmi hilal.'),
    ].join('\n'), '🌙'))
  }

  if (cmdName === 'jadwalsholat' || cmdName === 'jadwal') {
    return m.reply(card('Jadwal Sholat', [
      'Jadwal sholat *belum tersedia* di bot ini.',
      '',
      'Bot tidak mengarang jam sholat: jadwal yang benar butuh metode hisab dan sumber resmi sesuai lokasi, dan bot ini tidak memakai API luar.',
      '',
      'Sementara pakai jadwal masjid setempat / aplikasi resmi Kemenag (Bimas Islam) untuk kotamu.',
      '',
      'Yang sudah ada: `.hijriah` · `.kiblat <lat> <lon>` · `.niatsholat`',
    ].join('\n'), '🕌'))
  }

  if (cmdName === 'kiblat' || cmdName === 'qibla') {
    const coord = parseKoordinat(q)
    if (!coord) return m.reply(usage('Arah Kiblat', '.kiblat -6.2 106.8',
      'Isi latitude & longitude lokasimu (contoh Jakarta). Boleh juga `.kiblat -6,2 106,8`. Ambil koordinat dari aplikasi peta.'))
    const r = qibla(coord.lat, coord.lon)
    if (r.diKaaba) return m.reply(card('Arah Kiblat', 'Kamu praktis di Ka\'bah; arah mata angin tidak terdefinisi dari titik ini.', '🧭'))
    return m.reply(card('Arah Kiblat', [
      row('Dari', `${coord.lat}, ${coord.lon}`),
      row('Arah', `${r.bearing.toFixed(1)}° dari Utara (${r.arah})`),
      row('Jarak ke Ka\'bah', `${Math.round(r.distanceKm).toLocaleString('id-ID')} km`),
      '',
      note('Hitungan great-circle lokal dari koordinat input. Putar searah jarum jam dari Utara sebesar sudut di atas.'),
    ].join('\n'), '🧭'))
  }

  if (['tanggal', 'jam', 'waktu'].includes(cmdName)) {
    const now = new Date()
    return m.reply(card('Tanggal & Jam', [
      row('Tanggal', formatTanggalWIB(now)),
      row('Hijriah', hijriah(now).text),
      row('WIB', `${formatJam(now, 'Asia/Jakarta')} (Jakarta)`),
      row('WITA', `${formatJam(now, 'Asia/Makassar')} (Makassar)`),
      row('WIT', `${formatJam(now, 'Asia/Jayapura')} (Jayapura)`),
    ].join('\n'), '🕐'))
  }

  if (['runtime', 'uptime', 'speed', 'botinfo'].includes(cmdName)) {
    const info = runtimeInfo()
    // Latensi pesan hanya kalau timestamp pesan tersedia; bukan ping jaringan.
    const ts = Number(m.raw?.messageTimestamp || 0)
    const latency = ts > 0 ? Math.max(0, Math.round(Date.now() / 1000 - ts)) : null
    return m.reply(card('Runtime Bot', [
      row('Uptime', info.uptime),
      row('Node', info.node),
      row('Platform', info.platform),
      row('Memori', `RSS ${info.rssMB} MB · heap ${info.heapMB} MB`),
      row('Jam WIB', formatJam(new Date(), 'Asia/Jakarta')),
      ...(latency !== null ? [row('Umur pesan', `±${latency} detik saat diproses`)] : []),
      '',
      note('Ping command khusus owner: `.ping`'),
    ].join('\n'), '⚡'))
  }

  if (cmdName === 'owner' || cmdName === 'kontak') {
    const c = ownerContacts()
    const lines = [row('Bot', c.bot), row('Owner', c.name)]
    if (c.numbers.length) {
      lines.push('', '*Kontak owner*',
        ...c.numbers.map(n => bullet(`wa.me/${n}`)))
    } else {
      lines.push('', 'Nomor owner belum diatur di config bot.')
    }
    if (c.web) lines.push('', bullet(`Web AKSPEN: ${c.web}`))
    if (isOwner) lines.push('', note('Kamu terdeteksi sebagai owner.'))
    return m.reply(card('Owner & Kontak', lines.join('\n'), '👑'))
  }

  if (cmdName === 'rules' || cmdName === 'peraturan') {
    return m.reply(card('Rules AKSPEN RUSA',
      RULES_AKSPEN.map((r, i) => `${i + 1}. ${r}`).join('\n'), '📜'))
  }

  if (cmdName === 'faq') {
    const hits = findFaq(q)
    if (!hits.length) return m.reply(usage('FAQ AKSPEN', '.faq novel',
      `Tidak ada FAQ cocok “${q}”. Lihat semua: \`.faq\``))
    return m.reply(card('FAQ AKSPEN',
      hits.map(f => `*${f.tanya}*\n${f.jawab}`).join('\n\n'), '❓'))
  }
}

handler.help = [
  'islami', 'asmaulhusna [daftar|cari|acak]', 'dzikir [lafaz] [target]',
  'doa [nama|acak]', 'ayatkursi', 'niatsholat [nama]', 'bacaan [nama]',
  'hijriah [YYYY-MM-DD]', 'jadwalsholat', 'kiblat <lat> <lon>',
  'tanggal', 'runtime', 'owner', 'rules', 'faq [kata kunci]',
]
handler.tags = ['islami', 'utilitas']
handler.command = /^(islami|asmaulhusna|asmaul|husna|dzikir|zikir|doa|ayatkursi|niatsholat|niat|bacaansholat|bacaan|hijriah|hijri|jadwalsholat|jadwal|kiblat|qibla|tanggal|jam|waktu|runtime|uptime|speed|botinfo|owner|kontak|rules|peraturan|faq)$/i
export default handler

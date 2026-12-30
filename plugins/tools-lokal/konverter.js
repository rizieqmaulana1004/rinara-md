// Tools lokal: converter / sticker / text utility (referensi
// PREM18, ditulis ulang). Semua lokal Node bawaan — tanpa API
// luar, tanpa dependency baru, tanpa eval. QR teks memakai
// qrcode-terminal yang SUDAH ada di package.json (buat pairing),
// bukan API. Sticker: JPG/PNG/WebP via sharp, video/GIF via
// ffmpeg-static, semua lokal. Bisa reply media atau caption
// .sticker langsung di gambar/video yang dikirim.
import {
  base64Encode, base64Decode, binaryEncode, binaryDecode, hexEncode,
  hexDecode, morseEncode, morseDecode, rot13, urlEncode, urlDecode,
  jsonFormat, reverseText, upperText, lowerText, titleCase, slugify,
  countText, calculate, formatAngka, parseUnitConversion, daftarSatuan,
  toRoman, fromRoman, terbilang, generatePassword, generateUuid,
  hashText, certificateText, quoteText, quotedMediaInfo, isWebp,
  mediaMagic,
} from '../../lib/konverter.js'
import { mediaToSticker, stickerToImage } from '../../lib/sticker.js'
import { card, panel, cmdLine, usage, row, bullet, head, footer, err } from '../../lib/ui.js'

const MAX_MEDIA = 10 * 1024 * 1024

// Hasil transformasi: header box + isi polos mono biar gampang
// disalin; dipotong aman kalau kepanjangan buat satu pesan WA.
function hasil(m, judul, output, catatan = '') {
  let out = String(output)
  let potong = ''
  if (out.length > 3400) { out = out.slice(0, 3400); potong = '\n…(dipotong, hasil kepanjangan)' }
  const aman = out.replace(/```/g, '` ``')
  return m.reply(`${head('⚡', judul, '〔 ⚡ lokal 〕 tanpa API luar')}\n\n\`\`\`\n${aman}${potong}\n\`\`\`${footer(catatan || 'Lihat semua: .konverter')}`)
}
const gagal = (m, judul, contoh, e) =>
  m.reply(usage(judul, contoh, `⚠️ ${e.message}`))

export function menuKonverter() {
  return [
    card('Konverter & Teks', [
      'Semua jalan lokal di bot, tanpa API luar.',
      'Teks bisa diketik langsung atau di-reply.',
    ].join('\n'), '🔤'),
    panel('🔁', 'Encoding', [
      cmdLine('.base64 <teks>', 'encode'), cmdLine('.debase64 <base64>', 'decode'),
      cmdLine('.binary <teks>', 'ke biner'), cmdLine('.unbinary <biner>', 'dari biner'),
      cmdLine('.hex <teks>', 'ke hex'), cmdLine('.unhex <hex>', 'dari hex'),
      cmdLine('.morse <teks>', 'ke morse'), cmdLine('.unmorse <morse>', 'dari morse'),
      cmdLine('.rot13 <teks>'), cmdLine('.urlencode <teks>'), cmdLine('.urldecode <teks>'),
      cmdLine('.jsonformat <json>'), cmdLine('.jsonminify <json>'),
    ]),
    panel('✏️', 'Teks', [
      cmdLine('.reverse <teks>'), cmdLine('.upper <teks>'), cmdLine('.lower <teks>'),
      cmdLine('.title <teks>'), cmdLine('.slug <teks>'), cmdLine('.count <teks>', 'hitung kata/karakter'),
      cmdLine('.quote <teks> | <penulis>'), cmdLine('.sertifikat <nama> | <judul> | <deskripsi>'),
    ]),
    panel('🧮', 'Hitung & Satuan', [
      cmdLine('.kalkulator <ekspresi>', 'mis. (2+3)*4^2'),
      cmdLine('.suhu 100 c f'), cmdLine('.panjang 1 km m'),
      cmdLine('.berat 1 kg lb'), cmdLine('.data 1 gb mb'),
      cmdLine('.satuan 100 cm m', 'kategori otomatis'),
      cmdLine('.romawi 2026', 'atau .romawi MMXXVI'), cmdLine('.terbilang 1500000'),
    ]),
    panel('🔐', 'Acak & Hash', [
      cmdLine('.password [panjang] [tanpasimbol]'), cmdLine('.uuid [jumlah]'),
      cmdLine('.hash sha256 <teks>'), cmdLine('.sha256 <teks>'), cmdLine('.md5 <teks>'),
      cmdLine('.qr <teks>', 'QR teks lokal'),
    ]),
    panel('🖼️', 'Sticker', [
      cmdLine('.sticker', 'reply/caption gambar atau video'),
      cmdLine('.toimg', 'reply sticker jadi gambar'),
    ]),
  ].join('\n\n')
}

// Transformasi teks satu-argumen: command -> [judul, fungsi, contoh]
const TEKS = {
  base64: ['Base64 Encode', base64Encode, '.base64 halo dunia'],
  b64: ['Base64 Encode', base64Encode, '.base64 halo dunia'],
  debase64: ['Base64 Decode', base64Decode, '.debase64 aGFsbyBkdW5pYQ=='],
  unb64: ['Base64 Decode', base64Decode, '.debase64 aGFsbyBkdW5pYQ=='],
  binary: ['Teks ke Biner', binaryEncode, '.binary halo'],
  biner: ['Teks ke Biner', binaryEncode, '.binary halo'],
  unbinary: ['Biner ke Teks', binaryDecode, '.unbinary 01101000 01100001'],
  unbiner: ['Biner ke Teks', binaryDecode, '.unbinary 01101000 01100001'],
  hex: ['Teks ke Hex', hexEncode, '.hex halo'],
  unhex: ['Hex ke Teks', hexDecode, '.unhex 68616c6f'],
  morse: ['Teks ke Morse', morseEncode, '.morse sos'],
  unmorse: ['Morse ke Teks', morseDecode, '.unmorse ... --- ...'],
  rot13: ['ROT13', rot13, '.rot13 halo'],
  urlencode: ['URL Encode', urlEncode, '.urlencode halo dunia'],
  urldecode: ['URL Decode', urlDecode, '.urldecode halo%20dunia'],
  jsonformat: ['JSON Format', (t) => jsonFormat(t), '.jsonformat {"a":1}'],
  jsonminify: ['JSON Minify', (t) => jsonFormat(t, true), '.jsonminify { "a" : 1 }'],
  reverse: ['Balik Teks', reverseText, '.reverse halo'],
  upper: ['HURUF BESAR', upperText, '.upper halo'],
  uppercase: ['HURUF BESAR', upperText, '.upper halo'],
  lower: ['huruf kecil', lowerText, '.lower HALO'],
  lowercase: ['huruf kecil', lowerText, '.lower HALO'],
  title: ['Judul Tiap Kata', titleCase, '.title menulis cerita dan puisi'],
  titlecase: ['Judul Tiap Kata', titleCase, '.title menulis cerita dan puisi'],
  slug: ['Slug URL', slugify, '.slug Judul Bab Pertama!'],
  sha256: ['SHA-256', (t) => hashText('sha256', t), '.sha256 halo'],
  sha512: ['SHA-512', (t) => hashText('sha512', t), '.sha512 halo'],
  sha1: ['SHA-1', (t) => hashText('sha1', t), '.sha1 halo'],
  md5: ['MD5', (t) => hashText('md5', t), '.md5 halo'],
}
const SATUAN_CMD = { suhu: 'suhu', panjang: 'panjang', berat: 'berat', data: 'data', satuan: '' }
const CONTOH_SATUAN = { suhu: '.suhu 100 c f', panjang: '.panjang 1 km m',
  berat: '.berat 1 kg lb', data: '.data 1 gb mb', satuan: '.satuan 100 cm m' }

// Unduh media quoted via downloadMediaMessage Baileys.
// conn.downloadMediaMessage (socket) didahulukan — sekaligus
// jalur mock di test; fallback import dinamis dari 'baileys'.
async function unduhQuoted(m, conn) {
  const pesan = { key: m.quoted.key, message: m.quoted.raw }
  if (typeof conn?.downloadMediaMessage === 'function')
    return conn.downloadMediaMessage(pesan, 'buffer', {})
  const { downloadMediaMessage } = await import('baileys')
  return downloadMediaMessage(pesan, 'buffer', {},
    { reuploadRequest: conn?.updateMediaMessage })
}

async function sticker(m, conn, keGambar) {
  const judul = keGambar ? 'Sticker ke Gambar' : 'Buat Sticker'
  // Media bisa di-reply, atau dikirim langsung dengan caption .sticker
  const sumber = m.quoted?.raw
    ? { raw: m.quoted.raw, key: m.quoted.key }
    : { raw: m.raw?.message, key: m.raw?.key }
  const info = quotedMediaInfo(sumber.raw)
  if (!info.kind || !['image', 'sticker', 'video'].includes(info.kind))
    return m.reply(usage(judul, keGambar ? '.toimg' : '.sticker',
      keGambar ? 'Reply sticker-nya, lalu ketik `.toimg`.'
        : 'Kirim gambar/video dengan caption `.sticker`, atau reply media lalu ketik `.sticker`.'))
  if (keGambar && info.kind !== 'sticker')
    return m.reply(err(judul, 'Reply sticker-nya ya, bukan gambar biasa.'))
  let buf
  try {
    buf = typeof conn?.downloadMediaMessage === 'function'
      ? await conn.downloadMediaMessage({ key: sumber.key, message: sumber.raw }, 'buffer', {})
      : await unduhQuoted({ quoted: { key: sumber.key, raw: sumber.raw } }, conn)
  } catch { return m.reply(err(judul, 'Medianya gagal diunduh, coba kirim ulang ya.')) }
  if (!Buffer.isBuffer(buf) || !buf.length)
    return m.reply(err(judul, 'Medianya kosong/gagal diunduh.'))
  if (buf.length > MAX_MEDIA)
    return m.reply(err(judul, 'Medianya kegedean (maks 10 MB).'))
  try {
    if (keGambar) {
      const png = await stickerToImage(buf)
      return conn.sendMessage(m.chat, { image: png, caption: '🖼️ Sticker jadi gambar.' }, { quoted: m.raw })
    }
    const webp = info.kind === 'sticker' && isWebp(buf)
      ? buf : await mediaToSticker(buf, info.kind, info.mimetype)
    if (!isWebp(webp)) throw new Error('hasil bukan WebP')
    return conn.sendMessage(m.chat, { sticker: webp }, { quoted: m.raw })
  } catch (e) {
    console.error('[sticker]', e.message)
    return m.reply(err(judul, 'Gagal mengubah media jadi sticker. Coba gambar/video lain yang lebih pendek/kecil ya.'))
  }
}

let handler = async (m, { conn, command, text }) => {
  const cmd = String(command || '').toLowerCase()
  const input = (text || '').trim() || (m.quoted?.text || '').trim()
  try {
    if (['konverter', 'converter', 'convert', 'tool-lokal', 'tools-lokal'].includes(cmd))
      return m.reply(menuKonverter())

    if (TEKS[cmd]) {
      const [judul, fn, contoh] = TEKS[cmd]
      if (!input) return m.reply(usage(judul, contoh, 'Atau reply teksnya.'))
      try { return hasil(m, judul, fn(input)) }
      catch (e) { return gagal(m, judul, contoh, e) }
    }

    if (cmd === 'count' || cmd === 'hitungteks') {
      if (!input) return m.reply(usage('Hitung Teks', '.count <teks>', 'Atau reply teksnya.'))
      const c = countText(input)
      return m.reply(card('Hitung Teks', [
        row('Kata', c.kata), row('Karakter', c.karakter),
        row('Tanpa spasi', c.karakterTanpaSpasi), row('Kalimat', c.kalimat),
        row('Paragraf', c.paragraf), row('Baris', c.baris),
        row('Byte (UTF-8)', c.byte), row('Rata-rata huruf/kata', c.rataRataKata),
        ...(c.berulang.length ? ['', '*Kata berulang*',
          c.berulang.map(r => bullet(`${r.kata} — ${r.kali}x`)).join('\n')] : []),
      ].join('\n'), '🔤'))
    }

    if (['kalkulator', 'kalk', 'calc'].includes(cmd)) {
      if (!input) return m.reply(usage('Kalkulator', '.kalkulator (2+3)*4^2',
        'Operator + − * / % ^, persen 50%, fungsi sqrt/abs/round/floor/ceil/min/max/sin/cos/tan/log/ln/exp, konstanta pi/e/tau.'))
      try {
        const v = calculate(input)
        return m.reply(card('Kalkulator', [
          row('Ekspresi', input.slice(0, 120)), row('Hasil', formatAngka(v)),
        ].join('\n'), '🧮'))
      } catch (e) { return gagal(m, 'Kalkulator', '.kalkulator (2+3)*4^2', e) }
    }

    if (cmd in SATUAN_CMD) {
      const contoh = CONTOH_SATUAN[cmd]
      if (!input) return m.reply(usage('Konversi Satuan', contoh,
        SATUAN_CMD[cmd] ? `Satuan: ${daftarSatuan(SATUAN_CMD[cmd]).join(', ')}`
          : 'Suhu/panjang/berat/data, kategori dari satuannya.'))
      try {
        const r = parseUnitConversion(input, SATUAN_CMD[cmd])
        return m.reply(card(`Konversi ${r.kategori[0].toUpperCase() + r.kategori.slice(1)}`, [
          row('Dari', `${formatAngka(r.nilai)} ${r.dari}`),
          row('Jadi', `${formatAngka(r.hasil)} ${r.ke}`),
        ].join('\n'), '📐'))
      } catch (e) { return gagal(m, 'Konversi Satuan', contoh, e) }
    }

    if (cmd === 'romawi' || cmd === 'roman') {
      if (!input) return m.reply(usage('Angka Romawi', '.romawi 2026', 'Atau sebaliknya: `.romawi MMXXVI`'))
      try {
        return /^\d+$/.test(input)
          ? hasil(m, 'Angka Romawi', `${input} = ${toRoman(Number(input))}`)
          : hasil(m, 'Angka Romawi', `${input.toUpperCase()} = ${fromRoman(input)}`)
      } catch (e) { return gagal(m, 'Angka Romawi', '.romawi 2026', e) }
    }

    if (cmd === 'terbilang') {
      if (!input) return m.reply(usage('Terbilang', '.terbilang 1500000'))
      try { return hasil(m, 'Terbilang', terbilang(input.replace(/\./g, (d, i, s) =>
        // 1.500.000 gaya Indonesia = pemisah ribuan, bukan desimal.
        /^\d{1,3}(\.\d{3})+$/.test(s.trim()) ? '' : d))) }
      catch (e) { return gagal(m, 'Terbilang', '.terbilang 1500000', e) }
    }

    if (['password', 'passgen', 'genpass'].includes(cmd)) {
      const args = input.toLowerCase().split(/\s+/).filter(Boolean)
      const panjang = args.find(a => /^\d+$/.test(a)) || 16
      try {
        const pw = generatePassword(Number(panjang), {
          simbol: !args.some(a => ['tanpasimbol', 'nosymbol', 'simboloff'].includes(a)),
          angka: !args.includes('tanpaangka'),
          hurufBesar: !args.includes('kecilaja'),
        })
        return hasil(m, 'Password Acak', pw,
          'Dibuat lokal pakai crypto. Jangan bagikan password ini ke siapa pun.')
      } catch (e) { return gagal(m, 'Password Acak', '.password 20', e) }
    }

    if (cmd === 'uuid') {
      try { return hasil(m, 'UUID', generateUuid(input ? Number(input) : 1).join('\n')) }
      catch (e) { return gagal(m, 'UUID', '.uuid 3', e) }
    }

    if (cmd === 'hash') {
      const mHash = input.match(/^(\S+)\s+([\s\S]+)$/)
      if (!mHash) return m.reply(usage('Hash', '.hash sha256 <teks>',
        'Algoritma: sha256, sha512, sha1, md5.'))
      try { return hasil(m, `Hash ${mHash[1].toUpperCase()}`, hashText(mHash[1], mHash[2])) }
      catch (e) { return gagal(m, 'Hash', '.hash sha256 <teks>', e) }
    }

    if (cmd === 'sertifikat' || cmd === 'certificate') {
      const [nama, judul, deskripsi] = input.split('|').map(s => (s || '').trim())
      if (!nama) return m.reply(usage('Sertifikat Teks',
        '.sertifikat Rina Amelia | Juara Menulis | Lomba cerpen AKSPEN'))
      return hasil(m, 'Sertifikat', certificateText({
        nama, judul: judul || undefined, deskripsi: deskripsi || '',
      }), 'Versi teks lokal; gambar sertifikat butuh renderer gambar (tidak dipakai di sini).')
    }

    if (['quote', 'quotemaker', 'qmaker'].includes(cmd)) {
      const [isi, penulis] = input.split('|').map(s => (s || '').trim())
      if (!isi) return m.reply(usage('Quote Maker', '.quote Menulis adalah pulang. | Rina',
        'Atau reply teksnya, lalu ketik `.quote`.'))
      return hasil(m, 'Quote', quoteText(isi, penulis || ''),
        'Versi teks lokal; quote gambar butuh renderer gambar (tidak dipakai di sini).')
    }

    if (cmd === 'qr' || cmd === 'qrcode') {
      if (!input) return m.reply(usage('QR Teks', '.qr https://akspenrusa.my.id'))
      if (input.length > 500) return m.reply(err('QR Teks', 'Isi QR maks 500 karakter.'))
      try {
        // qrcode-terminal sudah dependency bot (pairing); lokal, bukan API.
        const qr = (await import('qrcode-terminal')).default
        const teksQr = await new Promise((resolve) =>
          qr.generate(input, { small: true }, resolve))
        return m.reply(`${head('⚡', 'QR Teks', '〔 ⚡ lokal 〕')}\n\n\`\`\`\n${teksQr.trimEnd()}\n\`\`\`${footer('Isi: ' + input.slice(0, 120) + '\nQR teks eksperimental, hasil pindai tergantung font/lebar layar.')}`)
      } catch {
        return m.reply(err('QR Teks',
          'Generator QR lokal tidak tersedia di instalasi ini, dan bot tidak memakai API QR luar.'))
      }
    }

    if (['sticker', 'stiker', 's'].includes(cmd)) return sticker(m, conn, false)
    if (['toimg', 'toimage'].includes(cmd)) return sticker(m, conn, true)

    return m.reply(menuKonverter())
  } catch (e) {
    return m.reply(err('Konverter & Teks', e.message || 'Ada gangguan, coba lagi ya.'))
  }
}
handler.help = ['konverter', 'base64 <teks>', 'debase64 <base64>', 'binary <teks>',
  'hex <teks>', 'reverse <teks>', 'upper <teks>', 'lower <teks>', 'title <teks>',
  'slug <teks>', 'count <teks>', 'kalkulator <ekspresi>', 'suhu 100 c f',
  'panjang 1 km m', 'berat 1 kg lb', 'data 1 gb mb', 'romawi 2026',
  'terbilang 1500000', 'password [panjang]', 'uuid [jumlah]', 'hash sha256 <teks>',
  'sertifikat <nama> | <judul>', 'quote <teks> | <penulis>', 'qr <teks>',
  'sticker (reply/caption gambar/video)', 'toimg (reply sticker)']
handler.tags = ['tools-lokal']
handler.command = /^(konverter|converter|convert|tools-lokal|tool-lokal|base64|b64|debase64|unb64|binary|biner|unbinary|unbiner|hex|unhex|morse|unmorse|rot13|urlencode|urldecode|jsonformat|jsonminify|reverse|upper|uppercase|lower|lowercase|title|titlecase|slug|count|hitungteks|kalkulator|kalk|calc|suhu|panjang|berat|data|satuan|romawi|roman|terbilang|password|passgen|genpass|uuid|hash|sha256|sha512|sha1|md5|sertifikat|certificate|quotemaker|qmaker|qr|qrcode|sticker|stiker|s|toimg|toimage)$/i
export default handler

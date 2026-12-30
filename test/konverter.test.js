import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  base64Encode, base64Decode, binaryEncode, binaryDecode, hexEncode,
  hexDecode, morseEncode, morseDecode, rot13, urlEncode, urlDecode,
  jsonFormat, reverseText, upperText, lowerText, titleCase, slugify,
  countText, calculate, convertUnit, parseUnitConversion, toRoman,
  fromRoman, terbilang, generatePassword, generateUuid, hashText,
  certificateText, quoteText, quotedMediaInfo, isWebp, mediaMagic,
} from '../lib/konverter.js'
import handler, { menuKonverter } from '../plugins/tools-lokal/konverter.js'

test('encoding round-trip + validasi', () => {
  assert.equal(base64Encode('halo dunia'), 'aGFsbyBkdW5pYQ==')
  assert.equal(base64Decode('aGFsbyBkdW5pYQ=='), 'halo dunia')
  assert.equal(base64Decode(base64Encode('senja 🌙')), 'senja 🌙')
  assert.throws(() => base64Decode('!!!!'), /valid/)
  assert.equal(binaryEncode('A'), '01000001')
  assert.equal(binaryDecode('01101000 01100001'), 'ha')
  assert.equal(binaryDecode(binaryEncode('é')), 'é')
  assert.throws(() => binaryDecode('012'), /biner/)
  assert.equal(hexEncode('halo'), '68616c6f')
  assert.equal(hexDecode('68 61 6c 6f'), 'halo')
  assert.throws(() => hexDecode('xyz'), /hex/)
  assert.equal(morseEncode('sos'), '... --- ...')
  assert.equal(morseDecode('... --- ... / ...'), 'sos s')
  assert.equal(rot13(rot13('Halo Dunia')), 'Halo Dunia')
  assert.equal(urlDecode(urlEncode('halo dunia&puisi')), 'halo dunia&puisi')
  assert.throws(() => urlDecode('%zz'), /valid/)
  assert.equal(jsonFormat('{"a":1}'), '{\n  "a": 1\n}')
  assert.equal(jsonFormat('{ "a" : 1 }', true), '{"a":1}')
  assert.throws(() => jsonFormat('{a:1}'), /JSON/)
})

test('teks: reverse/upper/lower/title/slug/count', () => {
  assert.equal(reverseText('halo'), 'olah')
  assert.equal(reverseText('a👨‍👩‍👧b'), 'b👨‍👩‍👧a')
  assert.equal(upperText('halo'), 'HALO')
  assert.equal(lowerText('HALO'), 'halo')
  assert.equal(titleCase('menulis cerita dan puisi'), 'Menulis Cerita dan Puisi')
  assert.equal(slugify('Judul Bab Pertama: Café!'), 'judul-bab-pertama-cafe')
  const c = countText('Halo dunia. Halo lagi!\n\nParagraf dua.')
  assert.equal(c.kata, 6); assert.equal(c.kalimat, 3); assert.equal(c.paragraf, 2)
  assert.ok(c.byte >= c.karakter)
})

test('kalkulator parser sendiri, tanpa eval', () => {
  assert.equal(calculate('(2+3)*4^2'), 80)
  assert.equal(calculate('2+3*4'), 14)
  assert.equal(calculate('-5+3'), -2)
  assert.equal(calculate('2^3^2'), 512) // kanan-asosiatif
  assert.equal(calculate('10%3'), 1) // modulo
  assert.equal(calculate('50%'), 0.5) // persen
  assert.equal(calculate('1,5+1,5'), 3) // desimal koma
  assert.equal(calculate('sqrt(16)+max(1,9)'), 13)
  assert.equal(calculate('sqrt(2.25)+min(5;3)'), 4.5)
  assert.ok(Math.abs(calculate('pi') - Math.PI) < 1e-12)
  assert.throws(() => calculate('1/0'), /nol/)
  assert.throws(() => calculate('process.exit()'), /tidak dikenal/)
  assert.throws(() => calculate('2+'), /belum selesai|diharapkan/)
  assert.throws(() => calculate('2;3'), /sisa|tidak dikenal/)
  assert.throws(() => calculate('sqrt(1,2)'), /1 argumen/)
})

test('konversi suhu/panjang/berat/data', () => {
  assert.equal(convertUnit('suhu', 100, 'c', 'f'), 212)
  assert.equal(convertUnit('suhu', 0, 'c', 'k'), 273.15)
  assert.equal(convertUnit('panjang', 1, 'km', 'm'), 1000)
  assert.equal(convertUnit('berat', 1, 'kg', 'g'), 1000)
  assert.equal(convertUnit('data', 1, 'gb', 'mb'), 1024)
  assert.deepEqual(parseUnitConversion('100 cm ke m'),
    { kategori: 'panjang', nilai: 100, dari: 'cm', ke: 'm', hasil: 1 })
  assert.equal(parseUnitConversion('32f c', 'suhu').hasil, 0)
  assert.throws(() => parseUnitConversion('100 cm kg'), /beda kategori|tidak dikenal/)
  assert.throws(() => convertUnit('panjang', 1, 'cm', 'parsec'), /satuan panjang/)
})

test('romawi + terbilang', () => {
  assert.equal(toRoman(2026), 'MMXXVI')
  assert.equal(fromRoman('MMXXVI'), 2026)
  assert.throws(() => toRoman(4000), /1–3999/)
  assert.throws(() => fromRoman('IIII'), /baku/)
  assert.throws(() => fromRoman('IC'), /baku/)
  assert.equal(terbilang(0), 'nol')
  assert.equal(terbilang(11), 'sebelas')
  assert.equal(terbilang(100), 'seratus')
  assert.equal(terbilang(1000), 'seribu')
  assert.equal(terbilang(1500000), 'satu juta lima ratus ribu')
  assert.equal(terbilang('3,14'), 'tiga koma satu empat')
  assert.equal(terbilang(-25), 'minus dua puluh lima')
  assert.throws(() => terbilang('abc'), /angka/)
})

test('password/uuid/hash crypto', () => {
  const pw = generatePassword(20)
  assert.equal(pw.length, 20)
  assert.match(pw, /[a-z]/); assert.match(pw, /[A-Z]/)
  assert.match(pw, /[0-9]/); assert.match(pw, /[^a-zA-Z0-9]/)
  assert.doesNotMatch(generatePassword(16, { simbol: false }), /[^a-zA-Z0-9]/)
  assert.throws(() => generatePassword(3), /4–128/)
  const [u] = generateUuid(1)
  assert.match(u, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  assert.equal(generateUuid(3).length, 3)
  assert.equal(hashText('sha256', 'halo'),
    'a4e63bcacf6c172ad84f9f4523c8f1acaf33676fa76d3258c67b7e7bbf16d777')
  assert.equal(hashText('md5', 'halo'), '57f842286171094855e51fc3a541c1e2')
  assert.throws(() => hashText('crc32', 'halo'), /algoritma/)
})

test('sertifikat/quote teks + info media', () => {
  const s = certificateText({ nama: 'Rina Amelia', judul: 'Juara Menulis',
    deskripsi: 'Lomba cerpen AKSPEN', tanggal: '30 Desember 2026' })
  assert.match(s, /SERTIFIKAT|JUARA MENULIS/)
  assert.match(s, /Rina Amelia/); assert.match(s, /30 Desember 2026/)
  assert.match(quoteText('Menulis adalah pulang.', 'Rina'), /Menulis adalah pulang\./)
  assert.match(quoteText('halo', 'Rina'), /— Rina/)
  assert.deepEqual(
    quotedMediaInfo({ imageMessage: { mimetype: 'image/webp' } }).kind, 'image')
  assert.equal(quotedMediaInfo({ ephemeralMessage: { message:
    { stickerMessage: { mimetype: 'image/webp' } } } }).kind, 'sticker')
  const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')])
  assert.equal(isWebp(webp), true); assert.equal(mediaMagic(webp), 'webp')
  assert.equal(mediaMagic(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'jpeg')
})

// ---------- plugin mock ----------
const mockM = (extra = {}) => {
  const sent = []
  const m = { chat: '6281@s.whatsapp.net', sender: '6281@s.whatsapp.net',
    raw: { key: { id: 'x' } }, mentionedJid: [], quoted: null,
    reply: async (t) => sent.push({ text: t }), ...extra }
  return { m, sent }
}
const webpBuf = () => Buffer.concat(
  [Buffer.from('RIFF'), Buffer.from([16, 0, 0, 0]), Buffer.from('WEBPVP8 '), Buffer.alloc(8)])

test('plugin: menu, transformasi, kalkulator, satuan, error ramah', async () => {
  assert.match(menuKonverter(), /\.konverter|\.base64/)
  assert.ok(handler.command.test('sticker') && handler.command.test('kalkulator'))
  assert.ok(!handler.command.test('hitung')) // milik plugin tools AKSPEN
  const { m, sent } = mockM()
  await handler(m, { conn: {}, command: 'konverter', text: '' })
  assert.match(sent.at(-1).text, /Konverter & Teks/)
  await handler(m, { conn: {}, command: 'base64', text: 'halo dunia' })
  assert.match(sent.at(-1).text, /aGFsbyBkdW5pYQ==/)
  await handler(m, { conn: {}, command: 'kalkulator', text: '(2+3)*4' })
  assert.match(sent.at(-1).text, /\*20\*/)
  await handler(m, { conn: {}, command: 'suhu', text: '100 c f' })
  assert.match(sent.at(-1).text, /212 f/)
  await handler(m, { conn: {}, command: 'terbilang', text: '1.500.000' })
  assert.match(sent.at(-1).text, /satu juta lima ratus ribu/)
  await handler(m, { conn: {}, command: 'debase64', text: '!!!!' })
  assert.match(sent.at(-1).text, /Cara pakai/)
  await handler(m, { conn: {}, command: 'upper', text: '' })
  assert.match(sent.at(-1).text, /Cara pakai/)
  // input dari quoted
  const q = mockM({ quoted: { text: 'halo', raw: {}, key: {} } })
  await handler(q.m, { conn: {}, command: 'upper', text: '' })
  assert.match(q.sent.at(-1).text, /HALO/)
  await handler(m, { conn: {}, command: 'password', text: '12 tanpasimbol' })
  assert.match(sent.at(-1).text, /Password Acak/)
  await handler(m, { conn: {}, command: 'sertifikat', text: 'Rina | Juara | Lomba' })
  assert.match(sent.at(-1).text, /Rina/)
  await handler(m, { conn: {}, command: 'qr', text: 'https://akspenrusa.my.id' })
  assert.match(sent.at(-1).text, /QR Teks/)
})

test('plugin: sticker JPG/PNG/video/caption + toimg', async () => {
  const sharp = (await import('sharp')).default
  const jpeg = await sharp({ create: { width: 80, height: 60, channels: 3, background: '#123456' } }).jpeg().toBuffer()
  const png = await sharp({ create: { width: 60, height: 60, channels: 4, background: '#654321' } }).png().toBuffer()
  const mk = (buf) => {
    const calls = []
    return { calls, conn: {
      downloadMediaMessage: async () => buf,
      sendMessage: async (chat, msg, opt) => calls.push(['send', chat, msg, opt]),
    } }
  }
  // JPG di-reply
  let { calls, conn } = mk(jpeg)
  let a = mockM({ quoted: { text: '', key: {}, raw: { imageMessage: { mimetype: 'image/jpeg' } } } })
  await handler(a.m, { conn, command: 'sticker', text: '' })
  assert.ok(isWebp(calls.find(c => c[0] === 'send')[2].sticker))
  // PNG caption langsung (tanpa quote)
  ;({ calls, conn } = mk(png))
  a = mockM(); a.m.raw = { key: {}, message: { imageMessage: { mimetype: 'image/png', caption: '.sticker' } } }
  await handler(a.m, { conn, command: 'sticker', text: '' })
  assert.ok(isWebp(calls.find(c => c[0] === 'send')[2].sticker))
  // video pendek -> sticker animasi WebP
  const { execFile } = await import('child_process')
  const { promisify } = await import('util')
  const ffmpeg = (await import('ffmpeg-static')).default
  const fs = await import('fs/promises'); const os = await import('os'); const path = await import('path')
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'rinara-test-'))
  const vid = path.join(dir, 'v.mp4')
  await promisify(execFile)(ffmpeg, ['-y','-f','lavfi','-i','color=c=red:s=64x64:d=1:r=10','-c:v','libx264','-pix_fmt','yuv420p',vid])
  const vidBuf = await fs.readFile(vid); await fs.rm(dir, { recursive: true, force: true })
  ;({ calls, conn } = mk(vidBuf))
  a = mockM({ quoted: { text: '', key: {}, raw: { videoMessage: { mimetype: 'video/mp4' } } } })
  await handler(a.m, { conn, command: 'sticker', text: '' })
  assert.ok(isWebp(calls.find(c => c[0] === 'send')[2].sticker))
  // toimg dari sticker -> PNG
  ;({ calls, conn } = mk(await sharp({ create: { width: 32, height: 32, channels: 4, background: '#111111' } }).webp().toBuffer()))
  a = mockM({ quoted: { text: '', key: {}, raw: { stickerMessage: { mimetype: 'image/webp' } } } })
  await handler(a.m, { conn, command: 'toimg', text: '' })
  const img = calls.find(c => c[0] === 'send')[2].image
  assert.ok(img[0] === 0x89 && img[1] === 0x50)
  // tanpa media: cara pakai
  const c = mockM(); await handler(c.m, { conn, command: 'sticker', text: '' })
  assert.match(c.sent.at(-1).text, /Cara pakai/)
})

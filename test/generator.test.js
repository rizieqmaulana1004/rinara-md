import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GENERATORS, GENERATOR_COMMANDS, GENERATOR_MAX_CHARS,
  generateCover, parseCoverResponse } from '../lib/generator.js'
import generatorPlugin, { createGeneratorHandler, formatGeneratorMenu,
  upsellMessage, coverCaption } from '../plugins/akspen/generator.js'
import { consume, FREE_DAILY_LIMIT } from '../lib/limit.js'
import { loadPlugins, handleMessage, state } from '../handler.js'
import { MENU } from '../plugins/akspen/menu.js'

const mMock = (over = {}) => {
  const sent = []
  const m = { chat: '628123@s.whatsapp.net', sender: '628123@s.whatsapp.net',
    raw: { key: { id: 'x' } }, quoted: null,
    reply: async t => sent.push(t),
    replyImage: async (url, caption) => sent.push({ image: url, caption }),
    ...over }
  return { m, sent }
}

test('generator: registry command + kind gen-*', () => {
  assert.deepEqual(GENERATOR_COMMANDS, ['generator', 'genjudul', 'gencover',
    'genbab', 'genlanjut', 'gentokoh', 'genhook', 'genending', 'genworld'])
  for (const [name, s] of Object.entries(GENERATORS)) {
    if (s.cover) { assert.equal(name, 'gencover'); continue }
    assert.equal(s.kind, 'gen-' + name.slice(3), name)
  }
  for (const c of GENERATOR_COMMANDS) assert.ok(generatorPlugin.command.test(c), c)
  assert.equal(generatorPlugin.command.test('genxyz'), false)
})

test('generator: free kena upsell semua command, AI tidak dipanggil, tanpa harga', async () => {
  let calls = 0
  const handler = createGeneratorHandler({
    premiumFn: () => false,
    analyzeFn: async () => { calls++; return 'x' },
    coverFn: async () => { calls++; return { url: 'https://x.id/a.png' } },
  })
  for (const c of GENERATOR_COMMANDS) {
    const { m, sent } = mMock()
    await handler(m, { command: c, text: 'tema fantasi sekolah sihir', isOwner: false })
    assert.match(sent.at(-1), /Premium AI/, c)
    assert.match(sent.at(-1), /khusus member \*premium\*/, c)
    assert.match(sent.at(-1), /\.premium/, c)
    assert.doesNotMatch(sent.at(-1), /Rp\s?\d/, c) // harga tidak di-hardcode
  }
  assert.equal(calls, 0)
  assert.match(upsellMessage(), /\.gencover/)
})

test('generator: premium + owner lolos, .generator tampilkan menu', async () => {
  const premium = createGeneratorHandler({ premiumFn: () => true })
  const a = mMock()
  await premium(a.m, { command: 'generator', text: '', isOwner: false })
  for (const c of GENERATOR_COMMANDS) assert.match(a.sent.at(-1), new RegExp('`\\.' + c + '[ `]'), c)
  // owner lolos walau bukan premium terdaftar
  const owner = createGeneratorHandler({ premiumFn: () => false })
  const b = mMock()
  await owner(b.m, { command: 'generator', text: '', isOwner: true })
  assert.match(b.sent.at(-1), /PREMIUM AI/)
  assert.match(formatGeneratorMenu(), /Khusus premium/)
})

test('generator teks: kind gen-* diteruskan, quoted dipakai, validasi bahan', async () => {
  const seen = []
  const handler = createGeneratorHandler({
    premiumFn: () => true,
    analyzeFn: async (kind, text) => { seen.push([kind, text]); return `hasil ${kind}` },
  })
  for (const name of ['genjudul', 'genbab', 'gentokoh', 'genhook', 'genending', 'genworld']) {
    const { m, sent } = mMock()
    await handler(m, { command: name, text: 'premis cerita yang cukup panjang', isOwner: false })
    assert.match(sent.at(-1), new RegExp('hasil gen-' + name.slice(3)), name)
  }
  assert.deepEqual(seen.map(([k]) => k),
    ['gen-judul', 'gen-bab', 'gen-tokoh', 'gen-hook', 'gen-ending', 'gen-world'])
  // genlanjut dari reply/quoted
  const q = mMock({ quoted: { text: 'x'.repeat(80) } })
  await handler(q.m, { command: 'genlanjut', text: '', isOwner: false })
  assert.deepEqual(seen.at(-1), ['gen-lanjut', 'x'.repeat(80)])
  // kosong -> cara pakai; kependekan; kepanjangan
  const e = mMock()
  await handler(e.m, { command: 'genjudul', text: '', isOwner: false })
  assert.match(e.sent.at(-1), /Cara pakai/)
  await handler(e.m, { command: 'genlanjut', text: 'pendek', isOwner: false })
  assert.match(e.sent.at(-1), /kependekan/)
  await handler(e.m, { command: 'genbab', text: 'x'.repeat(GENERATOR_MAX_CHARS + 1), isOwner: false })
  assert.match(e.sent.at(-1), /kepanjangan/)
})

test('generator cover: URL dikirim gambar, b64 dikirim buffer', async () => {
  const urlHandler = createGeneratorHandler({
    premiumFn: () => true,
    coverFn: async () => ({ url: 'https://media.example.id/cover.png', caption: 'Senja' }),
  })
  const a = mMock()
  await urlHandler(a.m, { command: 'gencover', text: 'Senja | romance', isOwner: false })
  assert.deepEqual(a.sent.at(-1), { image: 'https://media.example.id/cover.png',
    caption: coverCaption('Senja') })

  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3])
  const b64Handler = createGeneratorHandler({
    premiumFn: () => true,
    coverFn: async () => ({ buffer: png, mimetype: 'image/png', caption: '' }),
  })
  const sent = []
  const conn = { sendMessage: async (chat, msg, opt) => sent.push({ chat, msg, opt }) }
  const b = mMock()
  await b64Handler(b.m, { conn, command: 'gencover', text: 'Senja | romance', isOwner: false })
  assert.equal(sent.length, 1)
  assert.ok(Buffer.isBuffer(sent[0].msg.image))
  assert.equal(sent[0].msg.mimetype, 'image/png')
  assert.match(sent[0].msg.caption, /Generator Cover/)
  assert.ok(sent[0].msg.caption.length <= 1024)
})

test('cover: parse respons url/b64/data-uri/relatif + invalid', () => {
  assert.equal(parseCoverResponse({ url: 'https://x.id/a.png' }).url, 'https://x.id/a.png')
  assert.equal(parseCoverResponse({ image_url: 'https://x.id/b.png' }).url, 'https://x.id/b.png')
  assert.equal(parseCoverResponse({ url: '/media/c.png' }, 'https://akspenrusa.my.id').url,
    'https://akspenrusa.my.id/media/c.png')
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 9, 9])
  for (const data of [{ b64: png.toString('base64') },
      { b64_json: png.toString('base64') },
      { image_base64: png.toString('base64') },
      { image: `data:image/png;base64,${png.toString('base64')}` }]) {
    const r = parseCoverResponse(data)
    assert.ok(r.buffer.equals(png))
    assert.equal(r.mimetype, 'image/png')
  }
  assert.throws(() => parseCoverResponse({}), /cover_invalid/)
  assert.throws(() => parseCoverResponse({ b64: 'bukan!!base64' }), /cover_invalid/)
})

test('cover: POST /bot/cover + token, tanpa token, error server', async () => {
  await assert.rejects(() => generateCover('tema', { env: {} }), /ai_not_configured/)
  let seen
  const fetchFn = async (url, opt) => {
    seen = { url, opt }
    return { ok: true, json: async () => ({ url: 'https://x.id/cover.png', caption: 'Jadi' }) }
  }
  const r = await generateCover('Senja | romance',
    { env: { AKSPEN_BOT_TOKEN: 'token-bot' }, fetchFn })
  assert.match(seen.url, /akspenrusa\.my\.id\/api\/v1\/bot\/cover$/)
  assert.equal(seen.opt.headers['X-Bot-Token'], 'token-bot')
  assert.deepEqual(JSON.parse(seen.opt.body),
    { text: 'Senja | romance', prompt: 'Senja | romance' })
  assert.equal(r.url, 'https://x.id/cover.png')
  const limited = async () => ({ ok: false, status: 429, json: async () => ({}) })
  await assert.rejects(
    () => generateCover('tema', { env: { AKSPEN_BOT_TOKEN: 't' }, fetchFn: limited }),
    e => e.code === 'rate_limited')
  // 502 ai_image_unavailable: prompt cover final dari server
  // diteruskan, dan handler menampilkannya ke member.
  const unavailable = async () => ({ ok: false, status: 502,
    json: async () => ({ error: 'ai_image_unavailable',
      prompt: 'Book cover illustration, portrait 2:3, no text.' }) })
  await assert.rejects(
    () => generateCover('tema', { env: { AKSPEN_BOT_TOKEN: 't' }, fetchFn: unavailable }),
    e => e.code === 'ai_image_unavailable' && /portrait 2:3/.test(e.prompt))
  const handler = createGeneratorHandler({ premiumFn: () => true,
    coverFn: async () => { throw Object.assign(
      new Error('ai_image_unavailable'),
      { code: 'ai_image_unavailable', prompt: 'PROMPT-COVER-SIAP-PAKAI' }) } })
  const a = mMock()
  await handler(a.m, { command: 'gencover', text: 'Senja | romance', isOwner: false })
  assert.match(a.sent.join('\n'), /PROMPT-COVER-SIAP-PAKAI/)
  assert.doesNotMatch(a.sent.join('\n'), /Generatornya gagal jalan/)
})

test('generator: busy guard + error AI ramah', async () => {
  let release
  const handler = createGeneratorHandler({
    premiumFn: () => true,
    analyzeFn: () => new Promise(res => { release = () => res('beres') }),
  })
  const a = mMock()
  const first = handler(a.m, { command: 'genbab', text: 'outline bab satu yang panjang', isOwner: false })
  await new Promise(r => setImmediate(r))
  const b = mMock()
  await handler(b.m, { command: 'genjudul', text: 'fantasi', isOwner: false })
  assert.match(b.sent.at(-1), /masih jalan/)
  release(); await first
  assert.match(a.sent.at(-1), /beres/)

  const gagal = createGeneratorHandler({
    premiumFn: () => true,
    analyzeFn: async () => { throw Object.assign(new Error('x'), { code: 'ai_not_configured' }) },
  })
  const c = mMock()
  await gagal(c.m, { command: 'genhook', text: 'premis hook yang cukup', isOwner: false })
  assert.match(c.sent.at(-1), /belum dikonfigurasi/)
})

test('generator: exempt limit free (upsell tidak membakar limit)', () => {
  const db = {}
  for (const c of GENERATOR_COMMANDS)
    for (let i = 0; i < FREE_DAILY_LIMIT + 2; i++)
      assert.equal(consume('628444@s.whatsapp.net', c, db, '2026-12-31').ok, true, c)
  assert.equal(db.usage, undefined) // tidak ada pemakaian tercatat
})

test('generator: whitelist handler + menu panel Premium AI + free via handleMessage', async () => {
  const plugins = await loadPlugins()
  for (const c of GENERATOR_COMMANDS)
    assert.ok(plugins.some(p => p.command.test(c)), c)
  assert.match(MENU, /PREMIUM AI/)
  for (const c of GENERATOR_COMMANDS) assert.match(MENU, new RegExp('`\\.' + c + '[ `]'), c)

  const sent = []
  const conn = { user: { id: '628999@s.whatsapp.net' },
    sendMessage: async (chat, msg) => sent.push(msg.text) }
  const prev = state.selfMode; state.selfMode = false
  try {
    await handleMessage(conn, { key: { remoteJid: '628000000001@s.whatsapp.net', fromMe: false, id: 'g1' },
      message: { conversation: '.genjudul fantasi sekolah sihir' } })
  } finally { state.selfMode = prev }
  assert.equal(sent.length, 1)
  assert.match(sent[0], /Premium AI/)
  assert.match(sent[0], /khusus member \*premium\*/)
})

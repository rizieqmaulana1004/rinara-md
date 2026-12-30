import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseCommand, extractText, resolveSenderJid, normalizeNumber, handleMessage, loadPlugins, state } from '../handler.js'
import { formatEntries, searchEntries, formatInfo } from '../lib/akspen.js'
import { analyze, botConfig } from '../lib/analisis.js'
import { isPremium, addPremium, delPremium, listPremium } from '../lib/premium.js'

test('parseCommand prefix', () => {
  assert.deepEqual(parseCommand('.kamus rindu'), { command: 'kamus', text: 'rindu' })
  assert.deepEqual(parseCommand('.ai halo'), { command: 'tool', text: 'tanya-ai halo' })
  assert.deepEqual(parseCommand('.eja teks'), { command: 'tool', text: 'cek-ejaan teks' })
  assert.deepEqual(parseCommand('.analisis teks'), { command: 'analisis', text: 'teks' })
  assert.deepEqual(parseCommand('.materi'), { command: 'materi', text: '' }) // command dihapus: tidak ada alias/plugin-nya
  assert.equal(parseCommand('ai halo'), null)
  assert.equal(parseCommand('halo'), null)
  assert.equal(parseCommand('.'), null)
})

test('extractText', () => {
  assert.equal(extractText({ message: { conversation: 'hai' } }), 'hai')
  assert.equal(extractText({ message: { extendedTextMessage: { text: '.menu' } } }), '.menu')
})

test('format entries + info web', () => {
  assert.match(formatEntries('Kamus', 'rindu', [{ term: 'rindu', meaning: 'ingin bertemu' }]), /ingin bertemu/)
  assert.match(formatEntries('Kamus', 'xyz', []), /belum ditemukan/)
  assert.match(formatInfo(), /Baca materi & novel hanya di web/)
  const konj = formatEntries('Konjugasi', 'cinta', [{ term: 'cinta', type: 'konjugasi',
    meaning: 'Bentuk kata Indonesia: cinta',
    detail: 'bercinta (V;ACT), cintaku (N;SG;NEUT;PSS1S), cintanya (N;SG;NEUT;DEF), cintanya (N;SG;NEUT;PSS3S;DEF), mencintai (V;ACT;ITER)' }])
  assert.match(konj, /\*Kata kerja:\* bercinta, mencintai/)
  assert.match(konj, /\*Kata benda:\* cintaku, cintanya/)
  assert.doesNotMatch(konj, /V;|N;|ACT|PSS|NEUT|DEF|ITER/)
  const kol = formatEntries('Kolokasi', 'cinta', [{ term: 'cinta segitiga',
    meaning: 'Pasangan kata yang sering muncul bersama dalam korpus X (frekuensi 3, PMI 10.98).',
    example: 'Cinta segitiga itu rumit.', detail: 'kategori: Kolokasi; korpus: X; frekuensi: 3; PMI: 10.98' }])
  assert.doesNotMatch(kol, /PMI|frekuensi|korpus|kategori/i)
})

test('searchEntries pakai API AKSPEN publik', async () => {
  let seen = ''
  const fetchFn = async (url) => { seen = url; return { ok: true, json: async () => ({ results: [{ term: 'rindu' }] }) } }
  const r = await searchEntries('kosakata', 'rindu', 5, fetchFn)
  assert.equal(r[0].term, 'rindu')
  assert.match(seen, /akspenrusa\.my\.id\/api\/v1\/tools\/entries/)
})

test('analisis: endpoint bot AKSPEN + tanpa token', async () => {
  assert.deepEqual(botConfig({}), { web: 'https://akspenrusa.my.id', token: '' })
  await assert.rejects(() => analyze('analisis', 'x'.repeat(60), { env: {} }), /ai_not_configured/)
  const fetchFn = async (url, opt) => {
    assert.match(url, /akspenrusa\.my\.id\/api\/v1\/bot\/analyze$/)
    assert.equal(opt.headers['X-Bot-Token'], 'token-bot')
    const body = JSON.parse(opt.body)
    assert.equal(body.kind, 'dialog'); assert.ok(body.text.length > 50)
    return { ok: true, json: async () => ({ reply: '*Skor Total: 80/100*' }) }
  }
  const out = await analyze('dialog', 'x '.repeat(40), { env: { AKSPEN_BOT_TOKEN: 'token-bot' }, fetchFn })
  assert.match(out, /Skor Total/)
})

test('premium add/cek/hapus', () => {
  const db = {}
  assert.equal(isPremium('628111@s.whatsapp.net', db), false)
  addPremium('628111', 30, db)
  assert.equal(isPremium('628111@s.whatsapp.net', db), true)
  assert.equal(listPremium(db).length, 1)
  delPremium('628111', db)
  assert.equal(isPremium('628111@s.whatsapp.net', db), false)
})

import { consume, FREE_DAILY_LIMIT, FREE_DAILY_ANALYSIS } from '../lib/limit.js'
test('limit free harian + premium tanpa limit', () => {
  const db = {}
  const jid = '628222@s.whatsapp.net'
  for (let i = 0; i < FREE_DAILY_ANALYSIS; i++) assert.equal(consume(jid, 'analisis', db, '2026-12-30').ok, true)
  const blocked = consume(jid, 'analisis', db, '2026-12-30')
  assert.equal(blocked.ok, false); assert.equal(blocked.reason, 'analysis')
  // menu tidak makan limit, hari baru reset
  assert.equal(consume(jid, 'menu', db, '2026-12-30').ok, true)
  assert.equal(consume(jid, 'analisis', db, '2026-12-31').ok, true)
  // premium tanpa limit
  addPremium('628222', 30, db)
  for (let i = 0; i < FREE_DAILY_LIMIT + 5; i++) assert.equal(consume(jid, 'kamus', db, '2026-12-30').ok, true)
})

import { parseDaftar, registerAkspen, daftarAllowed } from '../lib/register.js'
import test2 from 'node:test'; import assert2 from 'node:assert'
test2('daftar parse+register mock', async()=>{ const d=parseDaftar('Rina Amelia | Rina.A | Rina@Email.com | passwordkuat123'); assert2.equal(d.username,'rina.a'); assert2.equal(parseDaftar('kurang'),null); let sent; const r=await registerAkspen(d, async(u,o)=>{sent=JSON.parse(o.body); return {ok:true,json:async()=>({user:{username:'rina.a'}})}}); assert2.equal(r.ok,true); assert2.equal(sent.password_confirmation,sent.password); const bad=await registerAkspen(d, async()=>({ok:false,status:409,json:async()=>({error:{code:'email_taken'}})})); assert2.match(bad.message,/sudah terdaftar/); assert2.equal(daftarAllowed('6281@s.whatsapp.net',0),true) })

import { groupSettings, setGroupSetting, renderWelcome, hasLink, isSpam, resetSpam, parseTargets, parseOnOff, validClock, topChat } from '../lib/group.js'
test('grup: setting, welcome, antilink, antispam, target', () => {
  const db = {}
  assert.equal(groupSettings('1@g.us', db).welcome, false)
  setGroupSetting('1@g.us', { welcome: true, antilink: true }, db)
  assert.equal(groupSettings('1@g.us', db).welcome, true)
  assert.equal(db.antilink['1@g.us'], true)
  assert.equal(renderWelcome('Halo @user di @group', { userJid: '6281@s.whatsapp.net', groupName: 'AKSPEN' }), 'Halo @6281 di AKSPEN')
  assert.equal(hasLink('cek https://example.com'), true)
  assert.equal(hasLink('halo semua'), false)
  resetSpam()
  let spam = false
  for (let i = 0; i < 6; i++) spam = isSpam('1@g.us', '6281@s.whatsapp.net', 1000 + i)
  assert.equal(spam, true)
  assert.deepEqual(parseTargets({ mentionedJid: ['6281@s.whatsapp.net'] }, '081234567890'), ['6281@s.whatsapp.net', '6281234567890@s.whatsapp.net'])
  assert.equal(parseOnOff('on'), true); assert.equal(parseOnOff('off'), false); assert.equal(parseOnOff('x'), null)
  assert.equal(validClock('07:00'), true); assert.equal(validClock('25:00'), false)
  assert.deepEqual(topChat('1@g.us', { groups: { '1@g.us': { chatCounts: { 6281: 3, 6282: 9 } } } })[0], ['6282', 9])
})
import grupPlugin from '../plugins/grup/grup.js'
test('grup plugin: hidetag + welcome toggle mock', async () => {
  const sent = []
  const conn = { sendMessage: async (chat, msg) => sent.push(msg) }
  const meta = { subject: 'AKSPEN', participants: [{ id: '6281@s.whatsapp.net', admin: 'admin' }, { id: '6282@s.whatsapp.net' }] }
  const m = { isGroup: true, chat: 'test-grup@g.us', raw: {}, mentionedJid: [], reply: async t => sent.push({ text: t }) }
  await grupPlugin(m, { conn, command: 'hidetag', text: 'pengumuman', isAdmin: true, isBotAdmin: true, groupMetadata: meta })
  assert.equal(sent[0].mentions.length, 2)
  await grupPlugin(m, { conn, command: 'welcome', text: 'on', isAdmin: true, isBotAdmin: true, groupMetadata: meta })
  assert.match(sent[1].text, /dinyalakan/)
  await grupPlugin(m, { conn, command: 'kick', text: '', isAdmin: false, isBotAdmin: true, groupMetadata: meta })
  assert.match(sent[2].text, /admin grup/)
})

test('LID sender: remoteJidAlt/participantAlt/lidMapping dikenali nomor owner', async () => {
  assert.equal(normalizeNumber('0812-3456-7890'), '6281234567890')
  assert.equal(await resolveSenderJid({}, { key: { remoteJid: '12345@lid', remoteJidAlt: '6281234567890@s.whatsapp.net' } }), '6281234567890@s.whatsapp.net')
  assert.equal(await resolveSenderJid({}, { key: { remoteJid: '1@g.us', participant: '12345@lid', participantAlt: '6281234567890@s.whatsapp.net' } }), '6281234567890@s.whatsapp.net')
  const conn = { signalRepository: { lidMapping: { getPNForLID: async () => '6281234567890@s.whatsapp.net' } } }
  assert.equal(await resolveSenderJid(conn, { key: { remoteJid: '12345@lid' } }), '6281234567890@s.whatsapp.net')
  assert.equal(await resolveSenderJid({}, { key: { remoteJid: '999@lid' } }), '999@lid')
})
test('handleMessage: .menu dari LID owner dibalas, non-owner mode self ditolak', async () => {
  await loadPlugins()
  const sent = []
  const conn = { user: { id: '628999@s.whatsapp.net' }, sendMessage: async (chat, msg) => sent.push(msg.text) }
  const prev = state.selfMode; state.selfMode = true
  try {
    // owner di config placeholder tidak valid; pakai env-free jalur self-chat bot
    await handleMessage(conn, { key: { remoteJid: '628999@s.whatsapp.net', fromMe: true, id: '1' }, message: { conversation: '.menu' } })
    assert.ok(sent.length >= 1)
    sent.length = 0
    await handleMessage(conn, { key: { remoteJid: '555@lid', fromMe: false, id: '2' }, message: { conversation: '.menu' } })
    assert.equal(sent.length, 0)
    // balasan bot fromMe di chat orang tidak diproses (anti loop)
    await handleMessage(conn, { key: { remoteJid: '628111@s.whatsapp.net', fromMe: true, id: '3' }, message: { conversation: '.menu' } })
    assert.equal(sent.length, 0)
  } finally { state.selfMode = prev }
})

import { MENU } from '../plugins/akspen/menu.js'
import { card, err, ok, usage, bar } from '../lib/ui.js'
test('tampilan premium, menu command ringkas tanpa link',()=>{
  assert.match(MENU,/Rinara-MD/)
  assert.doesNotMatch(MENU,/https?:\/\//)
  assert.match(MENU,/`\.ai /)
  assert.match(MENU,/`\.analisis /)
  assert.match(MENU,/╭─❒/); assert.doesNotMatch(MENU,/\.tool /)
  assert.match(card('X','isi'),/\*X\*/)
  assert.match(usage('X','.x 1'),/Cara pakai/)
  assert.equal(bar(1,2),'▰▰▰▰▰▱▱▱▱▱')
})


import { fetchRegistry, formatRegistry, findTool, _resetRegistryCache } from '../lib/registry.js'
test('registry tools dinamis dari web AKSPEN', async () => {
  _resetRegistryCache()
  const fetchFn = async (url) => {
    assert.match(url, /\/api\/v1\/tools\/registry$/)
    return { ok: true, json: async () => ({ tools: [
      { slug: 'tool-baru', category: 'Belajar', name: 'Tool Baru', desc: 'Baru di web', kind: 'web', url: 'https://akspenrusa.my.id/tools/tool-baru' },
    ] }) }
  }
  const tools = await fetchRegistry(fetchFn)
  assert.equal(findTool(tools, 'tool-baru').name, 'Tool Baru')
  assert.match(formatRegistry(tools), /\.tool-baru/)
})

// ---- Akun WA: tautkan/akunku/putuskan (materi/novel hanya web) ----
import { createBotApi, phoneOf, parseTautkan, BotApiError } from '../lib/botapi.js'
import { createAkun } from '../lib/akun.js'

test('botapi: kontrak /bot/* + header token + error ramah', async () => {
  const calls = []
  const fetchFn = async (url, opt = {}) => {
    calls.push({ url, method: opt.method || 'GET', headers: opt.headers, body: opt.body && JSON.parse(opt.body) })
    return { ok: true, status: 200, json: async () => ({}) }
  }
  const api = createBotApi({ env: { AKSPEN_BOT_TOKEN: 'token-bot' }, fetchFn })
  await api.link('628123', 'rina@email.com', 'rahasia123')
  await api.unlink('628123')
  await api.me('628123')
  assert.deepEqual(calls.map(c => `${c.method} ${c.url}`), [
    'POST https://akspenrusa.my.id/api/v1/bot/link',
    'DELETE https://akspenrusa.my.id/api/v1/bot/link',
    'GET https://akspenrusa.my.id/api/v1/bot/me?phone=628123',
  ])
  assert.ok(calls.every(c => c.headers['X-Bot-Token'] === 'token-bot'))
  assert.deepEqual(calls[0].body, { phone: '628123', email: 'rina@email.com', password: 'rahasia123' })
  assert.deepEqual(calls[1].body, { phone: '628123' })
  // base dari env + tanpa token tidak menembak server
  const custom = createBotApi({ env: { AKSPEN_API_URL: 'https://contoh.id/', AKSPEN_BOT_TOKEN: 't' }, fetchFn })
  await custom.me('628123')
  assert.match(calls.at(-1).url, /^https:\/\/contoh\.id\/api\/v1\/bot\/me/)
  await assert.rejects(() => createBotApi({ env: {}, fetchFn }).me('628123'),
    e => e instanceof BotApiError && e.code === 'bot_not_configured')
  const gagal = createBotApi({ env: { AKSPEN_BOT_TOKEN: 't' },
    fetchFn: async () => ({ ok: false, status: 404, json: async () => ({ error: 'not_linked', message: 'x' }) }) })
  await assert.rejects(() => gagal.me('628123'), /belum tertaut/)
  assert.equal(phoneOf('081234567890@s.whatsapp.net'), '6281234567890')
  assert.equal(phoneOf('12345@lid'), null)
  assert.deepEqual(parseTautkan('Rina@Email.com | rahasia123'), { email: 'rina@email.com', password: 'rahasia123' })
  assert.equal(parseTautkan('bukan-email | x'), null)
})

function akunMock(overrides = {}) {
  const sent = []
  const apiCalls = []
  const akun = createAkun({
    api: {
      link: async (...a) => { apiCalls.push(['link', ...a]); return { user: { full_name: 'Rina Amelia', username: 'rina' } } },
      unlink: async (...a) => { apiCalls.push(['unlink', ...a]); return {} },
      me: async (...a) => { apiCalls.push(['me', ...a]); return { user: { full_name: 'Rina Amelia', username: 'rina', email: 'rina@email.com' } } },
      ...overrides,
    },
  })
  const m = (text = '', extra = {}) => ({ chat: '6281234567890@s.whatsapp.net',
    sender: '6281234567890@s.whatsapp.net', isGroup: false, text,
    reply: async t => { sent.push(t) }, ...extra })
  return { akun, sent, apiCalls, m }
}

test('akun: tautkan/akunku/putuskan + grup & LID ditolak', async () => {
  const { akun, sent, apiCalls, m } = akunMock()
  await akun.handleCommand(m('', { isGroup: true, chat: '1@g.us' }),
    { command: 'tautkan', text: 'rina@email.com | rahasia123' })
  assert.match(sent.at(-1), /chat pribadi/)
  assert.equal(apiCalls.length, 0)
  await akun.handleCommand(m(), { command: 'tautkan', text: '' })
  assert.match(sent.at(-1), /\.tautkan email \| password/)
  await akun.handleCommand(m(), { command: 'tautkan', text: 'rina@email.com | rahasia123' })
  assert.match(sent.at(-1), /Akun Tertaut/)
  assert.match(sent.at(-1), /Hapus pesan password/)
  assert.deepEqual(apiCalls[0], ['link', '6281234567890', 'rina@email.com', 'rahasia123'])
  await akun.handleCommand(m(), { command: 'akunku', text: '' })
  assert.match(sent.at(-1), /@rina/)
  assert.match(sent.at(-1), /hanya di web/)
  await akun.handleCommand(m(), { command: 'putuskan', text: '' })
  assert.match(sent.at(-1), /Tautan Diputus/)
  assert.deepEqual(apiCalls.at(-1), ['unlink', '6281234567890'])
  await akun.handleCommand(m('', { sender: '12345@lid' }),
    { command: 'tautkan', text: 'rina@email.com | rahasia123' })
  assert.match(sent.at(-1), /belum terbaca/)
})

test('menu tanpa materi/baca/tes/novel, command lama tidak dibalas', async () => {
  const plugins = await loadPlugins()
  assert.doesNotMatch(MENU, /\.materi|\.baca|\.tes 1|\.progres|\.novel/)
  assert.match(MENU, /Baca materi & novel hanya di web/)
  assert.match(MENU, /\.tools/)
  assert.match(MENU, /\.tautkan/)
  for (const c of ['materi', 'baca', 'lanjut', 'tes', 'progres', 'novel'])
    assert.equal(plugins.some(p => p.command.test(c)), false, c)
  const sent = []
  const conn = { user: { id: '628999@s.whatsapp.net' }, sendMessage: async (chat, msg) => sent.push(msg.text) }
  const prev = state.selfMode; state.selfMode = false
  try {
    await handleMessage(conn, { key: { remoteJid: '6281234567890@s.whatsapp.net', fromMe: false, id: 't1' },
      message: { conversation: '.materi' } })
    await handleMessage(conn, { key: { remoteJid: '6281234567890@s.whatsapp.net', fromMe: false, id: 't2' },
      message: { conversation: 'A' } })
    assert.equal(sent.length, 0)
  } finally { state.selfMode = prev }
  const db = {}
  for (let i = 0; i < FREE_DAILY_LIMIT + 5; i++)
    assert.equal(consume('628333@s.whatsapp.net', 'tautkan', db, '2026-12-30').ok, true)
})

// ---- Webtools WA penuh: 32 slug web + 3 analisis = 35 ----
import { WEB_TOOLS, WEB_SLUGS, AI_SLUGS, ANALISIS_SLUGS, runLocalTool,
  createWebTools, formatDifferentiatedEntries, similarity, syllables,
  bedahImbuhan, extractDifficultWords } from '../lib/webtools.js'
import { FALLBACK_TOOLS, registryIsFallback } from '../lib/registry.js'
import { formatToolsMenu } from '../plugins/akspen/tools.js'
import { buildMenu, menuCaption, MENU_IMAGE } from '../plugins/akspen/menu.js'
import menuPlugin from '../plugins/akspen/menu.js'
import { isAnalysisCommand } from '../lib/limit.js'

const TEKS_BAB = 'Rina menatap jendela kamar itu lama sekali. Ia merasa sangat sedih dan takut. "Aku harus pergi sekarang," kata Rina pelan. Bima berdiri di ambang pintu, berumur 17 tahun, lalu berkata bahwa rahasia itu belum boleh dibuka. Kemarin Rina berjanji akan kembali, tetapi besok ia harus berangkat jauh. Tiba-tiba terdengar ketukan keras dari luar.'

test('webtools: 32 slug web terdaftar, mode lengkap, fallback 48', () => {
  assert.equal(WEB_SLUGS.length, 32)
  assert.equal(AI_SLUGS.size, 11)
  assert.equal(Object.keys(ANALISIS_SLUGS).length, 3)
  const modes = {}
  for (const s of WEB_SLUGS) modes[WEB_TOOLS[s].mode] = (modes[WEB_TOOLS[s].mode] || 0) + 1
  assert.deepEqual(modes, { lokal: 15, ai: 11, entries: 3, sesi: 3 })
  assert.equal(FALLBACK_TOOLS.length, 48)
  // registry baru: tidak ada kind web (cuma link), semua ai/entries/local/session
  assert.ok(FALLBACK_TOOLS.every(t => ['ai', 'entries', 'local', 'session'].includes(t.kind)),
    FALLBACK_TOOLS.filter(t => t.kind === 'web').map(t => t.slug).join(','))
  // semua slug web ada di fallback registry, tidak ada yang info/link saja
  for (const s of WEB_SLUGS) assert.ok(FALLBACK_TOOLS.some(t => t.slug === s), s)
  assert.ok(WEB_SLUGS.every(s => WEB_TOOLS[s].name && 'example' in WEB_TOOLS[s]))
})

test('webtools lokal: 15 slug jalan tanpa API', () => {
  let seed = 0.13
  const rng = () => (seed = (seed * 9301 + 49297) % 233280) / 233280
  const kasus = [
    ['cek-ejaan', 'saya pergi kemana aja, ijin dulu ya', /ke mana/],
    ['nama-tokoh', 'perempuan jawa 5', /Jawa/],
    ['cek-kemiripan', `${TEKS_BAB} | ${TEKS_BAB}`, /100%/],
    ['konsistensi-tokoh', TEKS_BAB, /Rina/],
    ['plot-hole', TEKS_BAB, /Plot Hole/],
    ['show-dont-tell', TEKS_BAB, /sedih/],
    ['cek-pov', TEKS_BAB, /POV dominan/],
    ['tata-bahasa', 'memperjuangkan', /juang/],
    ['struktur-kalimat', 'Rina membaca novel di perpustakaan.', /S: \*Rina\*/],
    ['puisi', 'pergi ke pasar membeli ikan / pulang membawa sayur segar / belajar rajin setiap hari / agar cita tercapai benar', /Pola rima/],
    ['pacing-cliffhanger', TEKS_BAB, /cliffhanger/],
    ['suara-tokoh-dialog', TEKS_BAB, /Profil suara/],
    ['linimasa-sastra', 'chairil', /Chairil/],
    ['false-friends-phrasal-irregular', 'actually', /sebenarnya/],
    ['bank-kutipan', 'perjuangan', /Kartini|Chairil/],
  ]
  for (const [slug, input, re] of kasus) {
    const out = runLocalTool(slug, input, rng)
    assert.ok(out.length > 10, slug)
    assert.match(out, re, slug)
  }
  // input kependekan -> usage dengan contoh, bukan hasil ngaco
  assert.match(runLocalTool('cek-pov', 'halo'), /Cara pakai/)
  assert.match(runLocalTool('cek-kemiripan', 'satu teks saja'), /\|/)
  assert.equal(similarity(TEKS_BAB, TEKS_BAB).cosine, 1)
  assert.equal(syllables('pergi'), 2)
  assert.equal(bedahImbuhan('memperjuangkan').dasar, 'juang')
  assert.ok(extractDifficultWords('perpustakaan klasik menyimpan naskah kuno').includes('perpustakaan'))
})

function webtoolsMock(overrides = {}) {
  const sent = [], aiCalls = [], searchCalls = []
  const wt = createWebTools({
    analyze: async (kind, text) => { aiCalls.push([kind, text]); return `hasil ${kind}` },
    searchEntries: async (type, q) => { searchCalls.push([type, q]); return [
      { term: q, meaning: 'arti contoh', example: 'Contoh kalimat memakai kata ini.',
        detail: 'kategori: Kosakata Sastra Klasik; sinonim: kangen; antonim: benci; kemunculan korpus klasik: 3 baris; karya contoh: Habis Gelap Terbitlah Terang — Kartini' },
    ] },
    api: { me: async () => ({ user: { full_name: 'Rina Amelia', username: 'rina' },
      progress: { materials_completed: 3, materials_total: 10 } }) },
    rng: () => 0.42,
    ...overrides,
  })
  const m = (extra = {}) => ({ chat: '6281234567890@s.whatsapp.net',
    sender: '6281234567890@s.whatsapp.net', isGroup: false,
    reply: async t => { sent.push(t) }, ...extra })
  return { wt, sent, aiCalls, searchCalls, m }
}

test('webtools AI: 11 slug via analyze(kind=slug)', async () => {
  const { wt, sent, aiCalls, m } = webtoolsMock()
  for (const slug of AI_SLUGS) {
    assert.equal(await wt.handle(m(), slug, 'teks masukan yang cukup panjang buat diproses AI AKSPEN, '.repeat(3)), true, slug)
    assert.match(sent.at(-1), new RegExp(`hasil ${slug}`), slug)
  }
  assert.deepEqual(aiCalls.map(c => c[0]), [...AI_SLUGS])
  // kependekan -> usage, AI tidak dipanggil
  const before = aiCalls.length
  await wt.handle(m(), 'kuis-pemahaman-teks', 'pendek')
  assert.equal(aiCalls.length, before)
  assert.match(sent.at(-1), /Cara pakai/)
  assert.equal(await wt.handle(m(), 'slug-ngaco', 'x'), false)
})

test('webtools entries: konkordansi/perpustakaan/kosakata bacaan', async () => {
  const { wt, sent, m } = webtoolsMock()
  await wt.handle(m(), 'konkordansi-klasik', 'cinta')
  assert.match(sent.at(-1), /Muncul \*3 kali\* di karya klasik/)
  assert.match(sent.at(-1), /Kartini/)
  await wt.handle(m(), 'perpustakaan-klasik', '')
  assert.match(sent.at(-1), /Sitti Nurbaya/)
  await wt.handle(m(), 'perpustakaan-klasik', 'kartini')
  assert.match(sent.at(-1), /Habis Gelap/)
  await wt.handle(m(), 'kosakata-bacaan-flashcard',
    'Perpustakaan itu menyimpan naskah kuno tentang perjuangan dan kemerdekaan bangsa.')
  assert.match(sent.at(-1), /flashcard/)
})

test('entries dibedakan: tesaurus vs contoh vs etimologi', () => {
  const results = [{ term: 'rindu', meaning: 'ingin bertemu', example: 'Rindu pada ibu tak pernah padam.',
    detail: 'kategori: Kosakata Sastra; bahasa: Indonesia; sinonim: kangen, kerinduan; antonim: benci' },
    { term: 'merindukan', meaning: 'sangat menginginkan', example: '', detail: '' }]
  const tes = formatDifferentiatedEntries('tesaurus', 'rindu', results)
  assert.match(tes, /Sinonim:\* kangen/)
  assert.match(tes, /Antonim:\* benci/)
  const contoh = formatDifferentiatedEntries('contoh-kalimat', 'rindu', results)
  assert.match(contoh, /💬 “Rindu pada ibu/)
  const etim = formatDifferentiatedEntries('etimologi-keluarga-kata', 'rindu', results)
  assert.match(etim, /Kategori: Kosakata Sastra/)
  assert.match(etim, /Keluarga kata:\* merindukan/)
  assert.notEqual(tes, contoh); assert.notEqual(contoh, etim)
})

test('webtools sesi: tes-cefr jawab satu-satu sampai hasil', async () => {
  const { wt, sent, m } = webtoolsMock()
  await wt.handle(m(), 'tes-cefr', 'mulai')
  assert.match(sent.at(-1), /Soal 1 dari 12/)
  await wt.handle(m(), 'tes-cefr', 'z')
  assert.match(sent.at(-1), /a\/b\/c\/d/)
  // kunci jawaban CEFR: a b c a b b b c b a b b
  for (const a of 'abca bbbc babb'.replace(/\s/g, '')) await wt.handle(m(), 'tes-cefr', a)
  assert.match(sent.at(-1), /Hasil Tes CEFR/)
  assert.match(sent.at(-1), /C1/)
  await wt.handle(m(), 'tes-cefr', 'mulai')
  await wt.handle(m(), 'tes-cefr', 'batal')
  assert.match(sent.at(-1), /dibatalkan/)
})

test('webtools sesi: flashcard-srs balik/nilai/tambah/daftar', async () => {
  const { wt, sent, m } = webtoolsMock()
  await wt.handle(m(), 'flashcard-srs', 'tambah ambang | batas awal')
  assert.match(sent.at(-1), /Kartu Ditambah/)
  await wt.handle(m(), 'flashcard-srs', 'daftar')
  assert.match(sent.at(-1), /ambang/)
  await wt.handle(m(), 'flashcard-srs', 'mulai')
  assert.match(sent.at(-1), /Balik kartu/)
  await wt.handle(m(), 'flashcard-srs', 'bisa') // belum dibalik -> ditolak
  assert.match(sent.at(-1), /Balik kartunya dulu/)
  await wt.handle(m(), 'flashcard-srs', 'balik')
  assert.match(sent.at(-1), /Nilai ingatanmu/)
  await wt.handle(m(), 'flashcard-srs', 'bisa')
  assert.match(sent.at(-1), /Kartu|Flashcard/)
  await wt.handle(m(), 'flashcard-srs', 'batal')
  assert.match(sent.at(-1), /diakhiri/)
})

test('webtools sesi: riwayat-analisis info akun tertaut', async () => {
  const { wt, sent, m } = webtoolsMock()
  await wt.handle(m(), 'riwayat-analisis', '')
  assert.match(sent.at(-1), /Rina Amelia/)
  assert.match(sent.at(-1), /riwayat-analisis/)
  // pengirim LID ditolak jujur
  await wt.handle(m({ sender: '12345@lid' }), 'riwayat-analisis', '')
  assert.match(sent.at(-1), /belum terbaca/)
})

test('limit: .tool slug AI/analisis kena limit analisis, sesi bebas', () => {
  assert.equal(isAnalysisCommand('analisis'), true)
  assert.equal(isAnalysisCommand('tool', 'analisis-bab teks'), true)
  assert.equal(isAnalysisCommand('tool', 'tanya-ai halo'), true)
  assert.equal(isAnalysisCommand('tool', 'translate en: halo'), true)
  assert.equal(isAnalysisCommand('tool', 'cek-ejaan teks'), false)
  const db = {}
  const jid = '628444@s.whatsapp.net'
  for (let i = 0; i < FREE_DAILY_ANALYSIS; i++)
    assert.equal(consume(jid, 'tool', db, '2026-12-30', 'tanya-ai halo').ok, true)
  const blocked = consume(jid, 'tool', db, '2026-12-30', 'analisis-bab teks')
  assert.equal(blocked.ok, false); assert.equal(blocked.reason, 'analysis')
  // sesi jawab-satu-satu tidak makan limit
  for (let i = 0; i < FREE_DAILY_LIMIT + 5; i++)
    assert.equal(consume(jid, 'tool', db, '2026-12-30', 'tes-cefr a').ok, true)
  assert.equal(consume(jid, 'tools', db, '2026-12-30').ok, true)
})

test('registry fallback: API down -> cache lama / fallback statis', async () => {
  _resetRegistryCache()
  const down = async () => { throw new Error('network down') }
  const fb = await fetchRegistry(down)
  assert.equal(fb.length, 48)
  assert.equal(registryIsFallback(), true)
  assert.equal(findTool(fb, 'cek-ejaan').name, 'Cek Ejaan PUEBI/EYD')
  // fetch berikutnya berhasil -> cache dinamis menggantikan fallback
  const up = async () => ({ ok: true, json: async () => ({ tools: [
    { slug: 'tool-baru', category: 'Belajar', name: 'Tool Baru', kind: 'web', url: 'https://x' }] }) })
  assert.equal((await fetchRegistry(up))[0].slug, 'tool-baru')
  assert.equal(registryIsFallback(), false)
  _resetRegistryCache()
})

test('.tools menu command ringkas', () => {
  const menu = formatToolsMenu(FALLBACK_TOOLS)
  assert.match(menu, /48 tools/)
  assert.match(menu, /`\.eja /)
  assert.match(menu, /`\.ai /)
  assert.match(menu, /`\.analisis /)
  assert.match(menu,/╭─❒/); assert.doesNotMatch(menu, /\.tool /)
  assert.match(formatToolsMenu(FALLBACK_TOOLS, { filter: 'ai' }), /\.ai /)
  assert.match(formatToolsMenu(FALLBACK_TOOLS, { fallback: true }), /cadangan/)
})


test('menu tandai mode + status, kirim gambar header dulu', async () => {
  assert.match(buildMenu({ selfMode: true }), /🔒 Self/)
  assert.match(buildMenu({ selfMode: false, isOwner: true }), /🌐 Public/)
  assert.match(buildMenu({ selfMode: false, isOwner: true }), /👑 Owner/)
  assert.match(menuCaption({ selfMode: false }), /Public/)
  assert.ok(menuCaption({}).length < 1024)
  assert.match(MENU_IMAGE, /opengraph-image$/)
  const sent = []
  const m = { sender: '6281234567890@s.whatsapp.net', chat: '6281234567890@s.whatsapp.net',
    replyImage: async (url, caption) => sent.push(['image', url, caption]),
    reply: async t => sent.push(['text', t]) }
  await menuPlugin(m, { command: 'menu', state: { selfMode: false }, isOwner: true })
  assert.equal(sent[0][0], 'image')
  assert.match(sent[0][2], /Public/)
  assert.match(sent[1][1], /Rinara-MD/)
  // gambar gagal -> menu teks tetap terkirim
  sent.length = 0
  m.replyImage = async () => { throw new Error('gambar gagal') }
  await menuPlugin(m, { command: 'menu', state: { selfMode: true }, isOwner: false })
  assert.equal(sent.length, 1)
  assert.match(sent[0][1], /🔒 Self/)
})

// ---- Fitur grup tambahan: mute/sider/vote/antitoxic/antilink jenis/dll ----
import { linkTypeHit, findBadword, silentMembers, startVote, castVote,
  delVote, voteCounts, parseEphemeral, ephemeralLabel, cleanBadword } from '../lib/group.js'

test('grup baru: antilink per jenis + antitoxic kata utuh', () => {
  assert.equal(linkTypeHit('cek https://vt.tiktok.com/abc', { antilinktt: true }), 'link TikTok')
  assert.equal(linkTypeHit('cek https://vt.tiktok.com/abc', { antilinkig: true }), null)
  assert.equal(linkTypeHit('gabung chat.whatsapp.com/xyz', { antilinkgc: true }), 'link grup WA')
  assert.equal(linkTypeHit('halo https://contoh.id', { antilinkgc: true, antilinkwa: true }), null)
  assert.equal(findBadword('dasar anjing kamu', []), 'anjing')
  assert.equal(findBadword('anjingnya lucu banget', []), null) // bukan kata utuh
  assert.equal(findBadword('halo sobat', ['sobat']), 'sobat')
  assert.equal(findBadword('halo semua', []), null)
  assert.equal(cleanBadword('  Kata-Kasar! '), 'kata kasar')
})

test('grup baru: sider LID-aware + vote satu suara bisa ganti + ephemeral', () => {
  const parts = [
    { id: '6281@s.whatsapp.net' },
    { id: '111@lid', phoneNumber: '6282@s.whatsapp.net' },
    { id: '6283@s.whatsapp.net' },
    { id: '628999@s.whatsapp.net' },
  ]
  const silent = silentMembers(parts, { 6281: 5, 6282: 2 }, ['628999@s.whatsapp.net'])
  assert.deepEqual(silent.map(p => p.id), ['6283@s.whatsapp.net'])
  const db = {}
  startVote('v@g.us', 'Lanjut bab baru?', '6281@s.whatsapp.net', db)
  castVote('v@g.us', '6282@s.whatsapp.net', 'up', db)
  castVote('v@g.us', '6283@s.whatsapp.net', 'up', db)
  castVote('v@g.us', '6283@s.whatsapp.net', 'down', db) // ganti suara
  assert.deepEqual(voteCounts(db.groups['v@g.us'].vote), { up: 1, down: 1 })
  assert.equal(castVote('tidak-ada@g.us', '6282@s.whatsapp.net', 'up', db), null)
  assert.equal(delVote('v@g.us', db).topic, 'Lanjut bab baru?')
  assert.equal(db.groups['v@g.us'].vote, null)
  assert.equal(parseEphemeral('on'), 86400)
  assert.equal(parseEphemeral('7hari'), 604800)
  assert.equal(parseEphemeral('90 hari'), 7776000)
  assert.equal(parseEphemeral('off'), 0)
  assert.equal(parseEphemeral('besok'), null)
  assert.equal(ephemeralLabel(604800), '7 hari')
})

test('grup plugin baru: sider/vote/getbio/react/totag/ephemeral/invite/badword', async () => {
  const sent = []
  const conn = {
    user: { id: '628999@s.whatsapp.net' },
    sendMessage: async (chat, msg) => sent.push({ chat, ...msg }),
    fetchStatus: async () => [{ id: '6282@s.whatsapp.net', status: { status: 'Penulis pemula ✍️' } }],
    groupToggleEphemeral: async (chat, sec) => sent.push({ ephemeral: sec }),
    groupInviteCode: async () => 'KODEUNDANG',
  }
  const meta = { subject: 'AKSPEN', participants: [
    { id: '6281@s.whatsapp.net', admin: 'admin' }, { id: '6282@s.whatsapp.net' },
    { id: '6283@s.whatsapp.net' }, { id: '628999@s.whatsapp.net', admin: 'admin' }] }
  const chat = 'test-grup-baru@g.us'
  const m = (extra = {}) => ({ isGroup: true, chat, raw: {}, mentionedJid: [],
    sender: '6281@s.whatsapp.net', reply: async t => sent.push({ chat, text: t }), ...extra })
  const admin = { conn, isAdmin: true, isBotAdmin: true, groupMetadata: meta }
  const member = { conn, isAdmin: false, isBotAdmin: true, groupMetadata: meta }

  await grupPlugin(m(), { ...admin, command: 'sider', text: '' })
  assert.match(sent.at(-1).text, /Silent Reader/)
  assert.ok(sent.at(-1).mentions.length >= 1)
  assert.ok(!sent.at(-1).mentions.includes('628999@s.whatsapp.net')) // bot tidak dihitung

  await grupPlugin(m(), { ...admin, command: 'vote', text: 'Bab baru minggu ini?' })
  assert.match(sent.at(-1).text, /Bab baru/)
  await grupPlugin(m({ sender: '6282@s.whatsapp.net' }), { ...member, command: 'upvote', text: '' })
  assert.match(sent.at(-1).text, /Setuju — \*1\*/)
  await grupPlugin(m({ sender: '6282@s.whatsapp.net' }), { ...member, command: 'downvote', text: '' })
  assert.match(sent.at(-1).text, /Tidak — \*1\*/)
  await grupPlugin(m(), { ...member, command: 'checkvote', text: '' })
  assert.match(sent.at(-1).text, /Vote Grup/)
  await grupPlugin(m(), { ...member, command: 'delvote', text: '' })
  assert.match(sent.at(-1).text, /admin grup/) // delvote khusus admin
  await grupPlugin(m(), { ...admin, command: 'delvote', text: '' })
  assert.match(sent.at(-1).text, /Vote Ditutup/)

  await grupPlugin(m(), { ...member, command: 'getbio', text: '628222222222' })
  assert.match(sent.at(-1).text, /Penulis pemula/)
  const noBio = { ...conn, fetchStatus: async () => [{ id: 'x', status: { status: null } }] }
  await grupPlugin(m(), { ...member, conn: noBio, command: 'getbio', text: '628222222222' })
  assert.match(sent.at(-1).text, /tidak memasang bio|disembunyikan/)

  await grupPlugin(m({ quoted: { key: { id: 'q1' }, text: 'halo' } }),
    { ...member, command: 'react', text: '❤️' })
  assert.equal(sent.at(-1).react.text, '❤️')
  await grupPlugin(m(), { ...member, command: 'react', text: '❤️' })
  assert.match(sent.at(-1).text, /Cara pakai/)

  await grupPlugin(m({ quoted: { key: { id: 'q2' }, text: 'pengumuman penting' } }),
    { ...admin, command: 'totag', text: '' })
  assert.match(sent.at(-1).text, /pengumuman penting/)
  assert.equal(sent.at(-1).mentions.length, 4)

  await grupPlugin(m(), { ...admin, command: 'ephemeral', text: '7hari' })
  assert.equal(sent.at(-2).ephemeral, 604800)
  assert.match(sent.at(-1).text, /7 hari/)
  await grupPlugin(m(), { ...admin, command: 'ephemeral', text: 'besok' })
  assert.match(sent.at(-1).text, /Cara pakai/)

  await grupPlugin(m(), { ...admin, command: 'invite', text: '628777123456' })
  assert.equal(sent.at(-2).chat, '628777123456@s.whatsapp.net')
  assert.match(sent.at(-2).text, /chat\.whatsapp\.com\/KODEUNDANG/)
  assert.match(sent.at(-1).text, /dikirim/)
  await grupPlugin(m({ mentionedJid: ['6282@s.whatsapp.net'] }), { ...admin, command: 'invite', text: '' })
  assert.match(sent.at(-1).text, /sudah jadi member/)

  await grupPlugin(m(), { ...admin, command: 'addbadword', text: 'sobat' })
  assert.match(sent.at(-1).text, /ditambahkan/)
  await grupPlugin(m(), { ...admin, command: 'listbadword', text: '' })
  assert.match(sent.at(-1).text, /sobat/)
  await grupPlugin(m(), { ...admin, command: 'delbadword', text: 'sobat' })
  assert.match(sent.at(-1).text, /dihapus/)
  await grupPlugin(m(), { ...admin, command: 'antilinktt', text: 'on' })
  assert.match(sent.at(-1).text, /Antilink TikTok dinyalakan/)
  await grupPlugin(m(), { ...admin, command: 'antilinktt', text: 'off' })
  await grupPlugin(m(), { ...admin, command: 'mute', text: 'on' })
  assert.match(sent.at(-1).text, /Mute.*dinyalakan/)
  await grupPlugin(m(), { ...admin, command: 'mute', text: 'off' })
  assert.match(sent.at(-1).text, /dimatikan/)
})

test('handler: mute abaikan member, admin tetap; antitoxic+antilinktt hapus', async () => {
  await loadPlugins()
  const chat = 'test-mute@g.us'
  const meta = { subject: 'AKSPEN', participants: [
    { id: '6281@s.whatsapp.net', admin: 'admin' }, { id: '6282@s.whatsapp.net' },
    { id: '628999@s.whatsapp.net', admin: 'admin' }] }
  const sent = []
  const conn = { user: { id: '628999@s.whatsapp.net' },
    groupMetadata: async () => meta,
    sendMessage: async (c, msg) => sent.push(msg) }
  const msg = (participant, text, id) => ({ key: { remoteJid: chat, participant, fromMe: false, id },
    message: { conversation: text } })
  const prev = state.selfMode; state.selfMode = false
  try {
    setGroupSetting(chat, { mute: true, antitoxic: false, antilinktt: false })
    await handleMessage(conn, msg('6282@s.whatsapp.net', '.infogrup', 'm1'))
    assert.equal(sent.length, 0) // member diabaikan saat mute
    await handleMessage(conn, msg('6281@s.whatsapp.net', '.mute off', 'm2'))
    assert.match(sent.at(-1).text, /dimatikan/) // admin tetap bisa matikan
    sent.length = 0
    setGroupSetting(chat, { antitoxic: true, antilinktt: true })
    await handleMessage(conn, msg('6282@s.whatsapp.net', 'dasar anjing', 'm3'))
    assert.ok(sent[0].delete) // pesan toxic dihapus
    assert.match(sent.at(-1).text, /Jaga bahasa/)
    sent.length = 0
    await handleMessage(conn, msg('6282@s.whatsapp.net', 'nonton vt.tiktok.com/abc', 'm4'))
    assert.ok(sent[0].delete)
    assert.match(sent.at(-1).text, /Link TikTok/)
    sent.length = 0
    await handleMessage(conn, msg('6281@s.whatsapp.net', 'dasar anjing', 'm5'))
    assert.equal(sent.length, 0) // admin tidak kena hapus
    setGroupSetting(chat, { antitoxic: false, antilinktt: false, mute: false })
  } finally { state.selfMode = prev }
})

test('grup baru: alias ringkas + bebas limit + menu', () => {
  assert.deepEqual(parseCommand('.mu on'), { command: 'mute', text: 'on' })
  assert.deepEqual(parseCommand('.bio 6282'), { command: 'getbio', text: '6282' })
  assert.deepEqual(parseCommand('.altt on'), { command: 'antilinktt', text: 'on' })
  assert.deepEqual(parseCommand('.uv'), { command: 'upvote', text: '' })
  const db = {}
  for (const c of ['mute', 'sider', 'vote', 'upvote', 'antitoxic', 'antilinktt', 'ephemeral', 'getbio', 'react', 'invite', 'totag'])
    for (let i = 0; i < FREE_DAILY_LIMIT + 2; i++)
      assert.equal(consume('628555@s.whatsapp.net', c, db, '2026-12-30').ok, true, c)
  assert.match(MENU, /\.sider/)
  assert.match(MENU, /\.vote/)
  assert.match(MENU, /\.antitoxic/)
  assert.match(grupPlugin.command.source, /antilinktg/)
})

import { sendMedia, mediaPayload } from '../plugins/scrape/scrape.js'
test('downloader: media langsung, tanpa URL raksasa', async () => {
  const giant = 'https://cdn.example.com/video.mp4?token=' + 'x'.repeat(500)
  const sent = [], replies = []
  const conn = { sendMessage: async (chat, payload) => sent.push(payload) }
  const m = { chat: '1@s.whatsapp.net', raw: {}, reply: async t => replies.push(t) }
  await sendMedia(m, conn, { title: 'Video Lucu', author: 'Rina', medias: [
    { type: 'video', url: giant, quality: 'HD' },
    { type: 'video', url: giant + '2', quality: 'SD' },
    { type: 'audio', url: giant + '3', quality: 'MP3' },
  ] }, 'https://vt.tiktok.com/abc/')
  assert.equal(sent.length, 1)
  assert.equal(sent[0].video.url, giant)
  assert.doesNotMatch(replies[0], /cdn\.example\.com|token=/)
  assert.match(replies[0], /Media terkirim/)
  // slideshow foto: semua dikirim, caption cuma pertama
  sent.length = 0; replies.length = 0
  await sendMedia(m, conn, { title: 'Foto', medias: [1,2,3].map(i =>
    ({ type: 'image', url: `https://cdn.example.com/${i}.jpg?sig=${'y'.repeat(200)}`, quality: `Foto ${i}` })) })
  assert.equal(sent.length, 3)
  assert.ok(sent[0].caption); assert.equal(sent[1].caption, undefined)
  assert.doesNotMatch(replies[0], /cdn\.example\.com/)
  // file jadi dokumen langsung; gagal kirim -> link sumber pendek saja
  assert.equal(mediaPayload({ type: 'file', url: 'https://x.id/a/b.pdf?sig=1' }, 'Materi').fileName, 'Materi.pdf')
  replies.length = 0
  const gagal = { sendMessage: async () => { throw new Error('too big') } }
  await sendMedia(m, gagal, { title: 'Besar', medias: [{ type: 'video', url: giant }] },
    'https://youtu.be/abcdefghijk')
  assert.doesNotMatch(replies[0], /cdn\.example\.com|token=/)
  assert.match(replies[0], /youtu\.be/)
})

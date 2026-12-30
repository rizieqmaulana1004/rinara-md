import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseCommand, extractText, resolveSenderJid, normalizeNumber, handleMessage, loadPlugins, state } from '../handler.js'
import { formatMaterials, formatNovels, formatEntries, searchEntries } from '../lib/akspen.js'
import { analyze, botConfig } from '../lib/analisis.js'
import { isPremium, addPremium, delPremium, listPremium } from '../lib/premium.js'

test('parseCommand prefix', () => {
  assert.deepEqual(parseCommand('.kamus rindu'), { command: 'kamus', text: 'rindu' })
  assert.equal(parseCommand('halo'), null)
  assert.equal(parseCommand('.'), null)
})

test('extractText', () => {
  assert.equal(extractText({ message: { conversation: 'hai' } }), 'hai')
  assert.equal(extractText({ message: { extendedTextMessage: { text: '.menu' } } }), '.menu')
})

test('format materi/novel/entries', () => {
  const m = formatMaterials([{ title: 'POV', slug: 'pov', type_name: 'Kepenulisan', level: 'Dasar', duration: '5 menit', keywords: [] }])
  assert.match(m, /POV/); assert.match(m, /\/materi\/pov/)
  const n = formatNovels([{ title: 'Anthophila-VI', slug: 'anthophila-vi', genre: 'mystery', status: 'ongoing', author: { display_name: 'Rizieq' } }])
  assert.match(n, /Anthophila-VI/); assert.match(n, /Berlanjut/)
  assert.match(formatEntries('Kamus', 'rindu', [{ term: 'rindu', meaning: 'ingin bertemu' }]), /ingin bertemu/)
  assert.match(formatEntries('Kamus', 'xyz', []), /belum ditemukan/)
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
import { card, err } from '../lib/ui.js'
test('tampilan balasan konsisten, menu tanpa link preview',()=>{assert.match(MENU,/RINARA-MD/);assert.doesNotMatch(MENU,/https?:\/\//);assert.match(MENU,/\.kamus rindu/);assert.match(card('X','isi'),/╭─「/);assert.match(err('X','gagal'),/⚠️ gagal/)})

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
  assert.match(formatRegistry(tools), /\.tool tool-baru/)
})

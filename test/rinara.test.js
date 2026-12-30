import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseCommand, extractText } from '../handler.js'
import { formatMaterials, formatNovels, formatEntries, searchEntries } from '../lib/akspen.js'
import { analyze, textStats, aiConfig } from '../lib/analisis.js'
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
  assert.match(formatEntries('Kamus', 'xyz', []), /tidak ditemukan/)
})

test('searchEntries pakai API AKSPEN publik', async () => {
  let seen = ''
  const fetchFn = async (url) => { seen = url; return { ok: true, json: async () => ({ results: [{ term: 'rindu' }] }) } }
  const r = await searchEntries('kosakata', 'rindu', 5, fetchFn)
  assert.equal(r[0].term, 'rindu')
  assert.match(seen, /akspenrusa\.my\.id\/api\/v1\/tools\/entries/)
})

test('analisis: statistik lokal + mock AI + tanpa key', async () => {
  const s = textStats('Satu kalimat. Dua kalimat!\n\nParagraf baru "dialog" di sini.')
  assert.equal(s.paragraf, 2); assert.ok(s.kata > 5)
  assert.deepEqual(aiConfig({}), { baseUrl: '', model: '', apiKey: '' })
  await assert.rejects(() => analyze('analisis', 'x'.repeat(60), { env: {} }), /ai_not_configured/)
  const fetchFn = async (url, opt) => {
    assert.match(url, /\/chat\/completions$/)
    const body = JSON.parse(opt.body)
    assert.equal(body.model, 'muse-chat'); assert.equal(body.max_tokens, 1800)
    assert.match(body.messages[0].content, /Skor per Aspek/)
    assert.match(body.messages[1].content, /STATISTIK SISTEM/)
    return { ok: true, json: async () => ({ choices: [{ message: { content: '*Skor Total: 80/100*' } }] }) }
  }
  const out = await analyze('dialog', 'x '.repeat(40), {
    env: { AKSPEN_AI_BASE_URL: 'https://example.test/v1', AKSPEN_AI_MODEL: 'muse-chat', AKSPEN_AI_API_KEY: 'test' },
    fetchFn,
  })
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

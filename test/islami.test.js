import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  ASMAUL_HUSNA, searchAsmaul, randomAsmaul,
  createDzikirStore, DOA, findDoa, AYAT_KURSI, NIAT, BACAAN,
  hijriah, parseTanggalInput, formatJam, parseKoordinat, qibla,
  formatDuration, ownerContacts, findFaq, RULES_AKSPEN,
} from '../lib/islami.js'
import handler from '../plugins/islami/islami.js'

test('asmaul husna: 99, cari nomor/nama/arti, acak deterministik', () => {
  assert.equal(ASMAUL_HUSNA.length, 99)
  assert.equal(ASMAUL_HUSNA[0].nama, 'Ar-Rahman')
  assert.equal(ASMAUL_HUSNA[98].nama, 'Ash-Shabur')
  assert.equal(searchAsmaul('1')[0].nama, 'Ar-Rahman')
  assert.equal(searchAsmaul('99')[0].no, 99)
  assert.deepEqual(searchAsmaul('100'), [])
  assert.ok(searchAsmaul('rahman').some(a => a.nama === 'Ar-Rahman'))
  assert.ok(searchAsmaul('pengampun').length >= 2)
  assert.equal(randomAsmaul(() => 0).no, 1)
  assert.equal(randomAsmaul(() => 0.999).no, 99)
})

test('dzikir store: mulai, tambah, target, reset, validasi', () => {
  const store = createDzikirStore()
  assert.equal(store.start('a', 'Subhanallah', 0), null)
  assert.equal(store.start('a', 'Subhanallah', 99999), null)
  const s = store.start('a', 'Subhanallah', 33)
  assert.equal(s.count, 0)
  assert.equal(store.add('a').count, 1)
  assert.equal(store.add('a', 32).count, 33)
  assert.equal(store.add('a', 0), null)
  assert.equal(store.add('tidak-ada'), null)
  // sesi user lain tidak ikut berubah
  store.start('b', 'Alhamdulillah', 10)
  assert.equal(store.get('a').count, 33)
  assert.equal(store.reset('a'), true)
  assert.equal(store.get('a'), null)
})

test('doa/ayat kursi/niat/bacaan lokal lengkap', () => {
  assert.ok(DOA.length >= 10)
  assert.equal(findDoa('makan').judul, 'Sebelum Makan')
  assert.equal(findDoa('sesudah makan').key, 'sesudahmakan')
  assert.equal(findDoa('acak', () => 0).key, DOA[0].key)
  assert.equal(findDoa('tidakada'), null)
  assert.match(AYAT_KURSI.arab, /الْحَيُّ الْقَيُّومُ/)
  assert.match(AYAT_KURSI.latin, /la ilaha illa huwal-hayyul-qayyum/i)
  for (const k of ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya', 'jumat']) assert.ok(NIAT[k], k)
  for (const k of ['fatihah', 'ruku', 'sujud', 'tasyahud', 'salam']) assert.ok(BACAAN[k], k)
})

test('hijriah via Intl + parse tanggal', () => {
  const h = hijriah(parseTanggalInput('2026-03-20'))
  assert.equal(h.day, 1)
  assert.equal(h.year, 1447)
  assert.match(h.text, /1447 H$/)
  assert.equal(parseTanggalInput('2026-02-31'), null)
  assert.equal(parseTanggalInput('20-03-2026'), null)
  assert.match(formatJam(new Date('2026-12-30T00:00:00Z'), 'Asia/Jakarta'), /^07:00:00$/)
})

test('kiblat: Jakarta ke barat laut, parse koordinat, validasi', () => {
  assert.deepEqual(parseKoordinat('-6.2, 106.8'), { lat: -6.2, lon: 106.8 })
  assert.deepEqual(parseKoordinat('-6,2 106,8'), { lat: -6.2, lon: 106.8 })
  assert.equal(parseKoordinat('91 106'), null)
  assert.equal(parseKoordinat('jakarta'), null)
  const r = qibla(-6.2, 106.8) // Jakarta
  assert.ok(r.bearing > 294 && r.bearing < 296, `bearing ${r.bearing}`)
  assert.equal(r.arah, 'Barat-Barat Laut')
  assert.ok(r.distanceKm > 7500 && r.distanceKm < 8300, `jarak ${r.distanceKm}`)
  assert.equal(qibla(21.4225, 39.8262).diKaaba, true)
  assert.equal(qibla(999, 0), null)
})

test('utilitas: durasi, kontak placeholder disaring, faq/rules', () => {
  assert.equal(formatDuration(3661), '1 jam 1 menit 1 detik')
  assert.equal(formatDuration(0), '0 detik')
  const c = ownerContacts({ ownerName: 'Rizieq', namebot: 'Rinara-MD', web: 'https://akspenrusa.my.id', owners: ['628xxxxxxxxxx'] })
  assert.deepEqual(c.numbers, [])
  const c2 = ownerContacts({ owners: ['6281234567890'] })
  assert.deepEqual(c2.numbers, ['6281234567890'])
  assert.ok(RULES_AKSPEN.length >= 5)
  assert.ok(findFaq('novel').some(f => f.key === 'novel'))
  assert.deepEqual(findFaq('zzzqqq'), [])
})

const mockM = (sender = '628111@s.whatsapp.net') => {
  const sent = []
  return {
    sent, sender, chat: sender,
    reply: async (t) => { sent.push(String(t)); return t },
  }
}

test('plugin: command regex tidak menabrak ping/info lama', () => {
  for (const c of ['islami', 'asmaulhusna', 'dzikir', 'doa', 'ayatkursi', 'niatsholat',
    'bacaan', 'hijriah', 'jadwalsholat', 'kiblat', 'tanggal', 'runtime', 'owner', 'rules', 'faq'])
    assert.match(c, handler.command, c)
  assert.doesNotMatch('ping', handler.command)
  assert.doesNotMatch('info', handler.command)
  assert.doesNotMatch('menu', handler.command)
})

test('plugin: asmaul daftar 3 pesan + cari + acak', async () => {
  const m = mockM()
  await handler(m, { conn: {}, command: 'asmaulhusna', text: 'daftar' })
  assert.equal(m.sent.length, 4) // 3 chunk + petunjuk
  assert.match(m.sent[0], /Ar-Rahman/)
  assert.match(m.sent[2], /Ash-Shabur/)
  const m2 = mockM()
  await handler(m2, { conn: {}, command: 'asmaulhusna', text: '1' })
  assert.match(m2.sent[0], /Maha Pengasih/)
})

test('plugin: dzikir sesi per pengirim sampai selesai', async () => {
  const m = mockM('628999@s.whatsapp.net')
  await handler(m, { conn: {}, command: 'dzikir', text: 'subhanallah 3' })
  assert.match(m.sent.at(-1), /0\/3/)
  await handler(m, { conn: {}, command: 'dzikir', text: '+' })
  await handler(m, { conn: {}, command: 'dzikir', text: '+ 2' })
  assert.match(m.sent.at(-1), /3\/3/)
  assert.match(m.sent.at(-1), /Target tercapai/)
  await handler(m, { conn: {}, command: 'dzikir', text: 'selesai' })
  assert.match(m.sent.at(-1), /Dzikir Selesai/)
  await handler(m, { conn: {}, command: 'dzikir', text: '+' })
  assert.match(m.sent.at(-1), /Belum ada sesi/)
})

test('plugin: jadwal sholat tidak dikarang, kiblat, hijriah, utilitas', async () => {
  const m = mockM()
  await handler(m, { conn: {}, command: 'jadwalsholat', text: 'jakarta' })
  assert.match(m.sent.at(-1), /belum tersedia/i)
  assert.doesNotMatch(m.sent.at(-1), /\b\d{2}:\d{2}\b/) // tidak ada jam karangan
  await handler(m, { conn: {}, command: 'kiblat', text: '-6.2 106.8' })
  assert.match(m.sent.at(-1), /295\.\d°|294\.\d°/)
  await handler(m, { conn: {}, command: 'kiblat', text: '' })
  assert.match(m.sent.at(-1), /Cara pakai/)
  await handler(m, { conn: {}, command: 'hijriah', text: '2026-03-20' })
  assert.match(m.sent.at(-1), /1447 H/)
  await handler(m, { conn: {}, command: 'tanggal', text: '' })
  assert.match(m.sent.at(-1), /WIB/)
  await handler(m, { conn: {}, command: 'runtime', text: '' })
  assert.match(m.sent.at(-1), /Uptime/)
  await handler(m, { conn: {}, command: 'owner', text: '', isOwner: false })
  assert.match(m.sent.at(-1), /Owner/)
  assert.doesNotMatch(m.sent.at(-1), /628x/)
  await handler(m, { conn: {}, command: 'rules', text: '' })
  assert.match(m.sent.at(-1), /plagiarisme/i)
  await handler(m, { conn: {}, command: 'faq', text: 'novel' })
  assert.match(m.sent.at(-1), /gratis/i)
  await handler(m, { conn: {}, command: 'ayatkursi', text: '' })
  assert.match(m.sent.at(-1), /Al-Baqarah: 255/)
  await handler(m, { conn: {}, command: 'islami', text: '' })
  assert.match(m.sent.at(-1), /asmaulhusna/)
})

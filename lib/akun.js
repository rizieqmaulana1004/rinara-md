// Akun AKSPEN di Rinara-MD: tautkan nomor WA ke akun web,
// cek tautan, putuskan. Baca materi & novel hanya di web,
// jadi bot tidak lagi menyediakan materi/baca/tes/novel.
import { botApi, BotApiError, phoneOf, parseTautkan } from './botapi.js'
import { card, err, ok, row, bullet } from './ui.js'

const userOf = (data) => data?.user || data?.me || data || {}

export function formatAccount(data, phone) {
  const u = userOf(data)
  const lines = [
    row('Nama', u.full_name || u.display_name || u.name || '-'),
    ...(u.username ? [row('Username', `@${u.username}`)] : []),
    ...(u.email ? [row('Email', u.email)] : []),
    row('Nomor WA tertaut', phone),
    '',
    bullet('Baca materi & novel hanya di web AKSPEN'),
    bullet('Putuskan tautan: `.putuskan`'),
  ]
  return card('Akun AKSPEN Kamu', lines.join('\n'))
}

export function createAkun(deps = {}) {
  const api = deps.api || botApi
  const now = deps.now || Date.now
  const linkAttempts = new Map() // phone -> [epoch,...] maks 3/jam

  function needPhone(m) {
    const phone = phoneOf(m.sender)
    if (!phone) {
      m.reply(err('Akun AKSPEN',
        'Nomor WA kamu belum terbaca bot (masih ID tersembunyi). Coba chat bot langsung dari nomor kamu ya.'))
    }
    return phone
  }

  async function handleCommand(m, { command, text }) {
    const cmd = command.toLowerCase()
    const arg = (text || '').trim()
    try {
      if (cmd === 'tautkan') {
        if (m.isGroup) return m.reply(err('Tautkan Akun',
          'Tautkan lewat chat pribadi bot ya, jangan di grup. Ada password soalnya.'))
        const data = parseTautkan(arg)
        if (!data) return m.reply(card('Tautkan Akun AKSPEN', [
          'Hubungkan nomor WA ini ke akun web AKSPEN kamu.',
          '',
          '`.tautkan email | password`',
          '',
          '*Contoh*',
          '`.tautkan rina@email.com | passwordkuat123`',
          '',
          'Belum punya akun? `.daftar` dulu.',
          '',
          '⚠️ Hapus pesan berisi password sesudah terkirim.',
        ].join('\n')))
        const phone = needPhone(m)
        if (!phone) return
        const attempts = (linkAttempts.get(phone) || []).filter(t => now() - t < 3600_000)
        if (attempts.length >= 3) {
          linkAttempts.set(phone, attempts)
          return m.reply(err('Tautkan Akun', 'Terlalu sering mencoba menautkan.\nTunggu 1 jam, lalu coba lagi ya.'))
        }
        attempts.push(now()); linkAttempts.set(phone, attempts)
        const result = await api.link(phone, data.email, data.password)
        const u = userOf(result)
        return m.reply(ok('Akun Tertaut',
          `Nomor WA ini sekarang terhubung ke *${u.full_name || u.display_name || u.username || data.email}*.\n\nCek akun: \`.ak\`\n\n⚠️ Hapus pesan password kamu di chat ini ya.`))
      }

      if (cmd === 'akunku' || cmd === 'putuskan') {
        if (m.isGroup) return m.reply(err('Akun AKSPEN',
          'Cek/putuskan akun lewat chat pribadi bot ya, biar data akunmu tidak kelihatan grup.'))
        const phone = needPhone(m)
        if (!phone) return
        if (cmd === 'akunku') return m.reply(formatAccount(await api.me(phone), phone))
        await api.unlink(phone)
        return m.reply(ok('Tautan Diputus',
          'Nomor WA ini tidak lagi terhubung ke akun AKSPEN.\nAkun di web tetap aman. Tautkan lagi kapan pun pakai `.tautkan`.'))
      }
    } catch (e) {
      if (e instanceof BotApiError) return m.reply(err('AKSPEN', e.message))
      console.error(`[rinara] akun ${cmd} gagal:`, e.message)
      return m.reply(err('AKSPEN', 'Ada gangguan menghubungi web AKSPEN. Coba lagi sebentar ya.'))
    }
  }

  return { handleCommand }
}

export const akun = createAkun()

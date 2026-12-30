// Belajar AKSPEN versi WhatsApp: daftar materi bernomor, baca isi
// materi per bagian, Tes Pemahaman satu soal sekali jawab, progres,
// dan tautan akun. State (daftar terakhir, posisi baca, sesi tes)
// per pengirim di memori bot; restart bot = mulai lagi dari .materi.
// Isi materi dari API publik /api/v1/akspen-materials, tes/akun dari
// API bot /api/v1/bot/* (lihat lib/botapi.js).
import { listMaterials, getMaterial, filterMaterials, AKSPEN_WEB } from './akspen.js'
import { botApi, phoneOf, parseTautkan, BotApiError } from './botapi.js'
import { card, head, item, err, ok, usage, row, bullet, bar, footer } from './ui.js'

export const SECTION_MAX = 1500 // maks karakter isi per bagian baca
export const LIST_MAX = 30 // maks materi ditampilkan sekali .materi
const STATE_TTL = 2 * 60 * 60 * 1000 // sesi tes server kedaluwarsa 2 jam
const LETTERS = 'ABCDEFGH'

// ---- Isi materi: markdown/HTML web -> teks WA per bagian ----

// Bersihkan markup jadi teks WA: heading jadi *tebal*, gambar dibuang,
// link jadi teksnya, **bold** jadi *bold*, tabel jadi baris biasa.
export function cleanMaterialText(raw) {
  let t = String(raw || '').replace(/\r\n?/g, '\n')
  t = t.replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr|blockquote)>/gi, '\n\n')
    .replace(/<li[^>]*>/gi, '- ')
    .replace(/<h[1-6][^>]*>/gi, '\n\n## ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
  t = t.replace(/!\[[^\]]*\]\([^)]*\)/g, '') // gambar markdown
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // link -> teks
    .replace(/^\s*\|?[\s:|-]+\|[\s:|-]*$/gm, '') // garis pemisah tabel
    .replace(/^\s*\|(.+)\|\s*$/gm, (_, cells) =>
      cells.split('|').map(c => c.trim()).filter(Boolean).join(' · '))
    .replace(/\*\*([^*]+)\*\*/g, '*$1*')
    .replace(/__([^_]+)__/g, '*$1*')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^>\s?/gm, '')
    .replace(/^\s*(-{3,}|\*{3,}|_{3,})\s*$/gm, '')
  return t.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

// Pecah isi jadi bagian maks ~1500 karakter: utamakan batas heading,
// lalu paragraf; paragraf raksasa dipecah per kalimat/kata. Heading
// nempel ke isi sesudahnya (tidak jadi bagian sendiri yang kosong).
export function splitSections(raw, max = SECTION_MAX) {
  const text = cleanMaterialText(raw)
  if (!text) return []
  const blocks = []
  for (const part of text.split(/\n\n+/)) {
    const lines = part.split('\n')
    let buf = []
    const flush = () => { if (buf.join('\n').trim()) blocks.push(buf.join('\n').trim()); buf = [] }
    for (const line of lines) {
      if (/^#{1,6}\s+/.test(line)) {
        flush()
        buf.push(`*${line.replace(/^#{1,6}\s+/, '').trim()}*`)
      } else buf.push(line)
    }
    flush()
  }
  const chunks = []
  for (const block of blocks) {
    if (block.length <= max) { chunks.push(block); continue }
    // Blok kepanjangan: pecah per kalimat, kalimat raksasa per kata.
    let cur = ''
    const push = () => { if (cur.trim()) chunks.push(cur.trim()); cur = '' }
    for (const sentence of block.split(/(?<=[.!?…])\s+/)) {
      if (sentence.length > max) {
        push()
        let rest = sentence
        while (rest.length > max) {
          let cut = rest.lastIndexOf(' ', max)
          if (cut < max / 2) cut = max
          chunks.push(rest.slice(0, cut).trim())
          rest = rest.slice(cut).trim()
        }
        cur = rest
      } else if ((cur + ' ' + sentence).trim().length > max) {
        push(); cur = sentence
      } else cur = (cur + ' ' + sentence).trim()
    }
    push()
  }
  // Gabung potongan berurutan selama masih muat, tapi jangan gabung
  // melewati heading baru supaya struktur materi tetap kerasa.
  const sections = []
  for (const chunk of chunks) {
    const last = sections[sections.length - 1]
    const startsHeading = /^\*[^*\n]+\*(\n|$)/.test(chunk)
    if (last && !startsHeading && last.length + 2 + chunk.length <= max) {
      sections[sections.length - 1] = `${last}\n\n${chunk}`
    } else sections.push(chunk)
  }
  return sections
}

// ---- Format ----

export function formatMaterialList(rows, { query = '', total = rows.length } = {}) {
  if (!rows.length) {
    return card('Materi AKSPEN', query
      ? `Belum ada materi cocok “${query}”.\nCoba kata kunci lain, atau \`.materi\` buat semua.`
      : 'Belum ada materi terbit.')
  }
  const body = rows.map((m, i) => item(i + 1, m.title,
    [m.type_name || m.theme, m.level, m.duration].filter(Boolean).join(' · '),
    m.summary ? String(m.summary).slice(0, 140) : '')).join('\n\n')
  const more = total > rows.length
    ? `\n\n_Dan ${total - rows.length} materi lain. Persempit pakai \`.materi <kata>\`._` : ''
  return `${head('📚', 'Materi AKSPEN', query ? `Hasil untuk “${query}”` : `${total} materi`)}

${body}${more}${footer('Baca: `.baca <nomor>` · Tes: `.tes <nomor>`')}`
}

export function formatSection(reading, intro = '') {
  const { title, slug, sections, index, meta } = reading
  const last = index >= sections.length - 1
  const next = last
    ? `Selesai. Kerjakan Tes Pemahamannya: \`.tes ${slug}\`\nAtau daftar materi lain: \`.materi\``
    : `Lanjut: ketik \`.lanjut\` (bagian ${index + 2}/${sections.length})`
  const sub = [meta, `Bagian ${index + 1} dari ${sections.length}`].filter(Boolean).join(' · ')
  return `${head('📚', title, sub)}\n\n${intro ? `${intro}\n\n` : ''}${sections[index]}${footer(next)}`
}

export function formatQuestion(quizState, intro = '') {
  const { title, questions, index } = quizState
  const q = questions[index]
  const options = q.options.map((o, i) => `❒ *${LETTERS[i]}.* ${o}`).join('\n')
  return `${head('📝', 'Tes Pemahaman', title)}\n\n${intro ? `${intro}\n\n` : ''}*Soal ${index + 1} dari ${questions.length}*  ${bar(index + 1, questions.length)}\n${q.question}\n\n${options}\n\n_Jawab pakai huruf/angka saja, contoh: A atau 1. Batal: ketik batal._`
}

export function formatQuizResult(result, quizState) {
  const score = result.score_percent ?? result.score ?? 0
  const passScore = result.pass_score ?? quizState.passScore
  const passed = !!result.passed
  const badges = (result.new_badges || []).map(b => b.name || b.slug).filter(Boolean)
  const lines = [
    row('Skor', `${score}${passScore != null ? ` / lulus ${passScore}` : ''}`),
    `   ${bar(score, 100)}`,
    ...(result.total != null ? [row('Soal', result.total)] : []),
    '',
    passed
      ? '🎉 *Lulus!* Materi ini tercatat selesai, sama kayak di web.'
      : 'Belum lulus. Baca lagi materinya, lalu coba lagi ya.',
    ...(badges.length ? ['', `🏅 Badge baru: *${badges.join(', ')}*`] : []),
    '',
    bullet(passed ? 'Lanjut materi lain: `.materi` · Progres: `.progres`'
      : `Baca ulang: \`.baca ${quizState.slug}\` · Ulangi tes: \`.tes ${quizState.slug}\``),
  ]
  return card(`Hasil Tes — ${quizState.title}`, lines.join('\n'))
}

// Profil dari GET /bot/me: bentuk {user:{...}, progress:{...}};
// field dibaca defensif karena kontrak progres belum dikunci server.
const userOf = (data) => data?.user || data?.me || data || {}
const progressOf = (data) => data?.progress || data?.progres || userOf(data).progress || {}

export function formatAccount(data, phone) {
  const u = userOf(data)
  const lines = [
    row('Nama', u.full_name || u.display_name || u.name || '-'),
    ...(u.username ? [row('Username', `@${u.username}`)] : []),
    ...(u.email ? [row('Email', u.email)] : []),
    row('Nomor WA tertaut', phone),
    '',
    bullet('Progres belajar: `.progres`'),
    bullet('Putuskan tautan: `.putuskan`'),
  ]
  return card('Akun AKSPEN Kamu', lines.join('\n'))
}

const PROGRESS_LABELS = [
  ['completed', 'Materi selesai'],
  ['materials_completed', 'Materi selesai'],
  ['completed_materials', 'Materi selesai'],
  ['materi_selesai', 'Materi selesai'],
  ['total', 'Total materi'],
  ['materials_total', 'Total materi'],
  ['total_materials', 'Total materi'],
  ['quizzes_passed', 'Tes lulus'],
  ['quiz_passed', 'Tes lulus'],
  ['tes_lulus', 'Tes lulus'],
  ['attempts', 'Percobaan tes'],
  ['badges_count', 'Badge'],
  ['badge_count', 'Badge'],
  ['points', 'Poin'],
  ['xp', 'XP'],
]

export function formatProgress(data) {
  const u = userOf(data)
  const p = progressOf(data)
  const lines = []
  const name = u.full_name || u.display_name || u.name || u.username
  if (name) lines.push(`*${name}*`, '')
  const seen = new Set()
  for (const [key, label] of PROGRESS_LABELS) {
    if (p[key] != null && !seen.has(label)) { lines.push(row(label, p[key])); seen.add(label) }
  }
  const doneN = p.completed ?? p.materials_completed
  const totalN = p.total ?? p.materials_total
  if (doneN != null && totalN) {
    const pct = Math.round((doneN / totalN) * 100)
    lines.push(row('Kemajuan', `${pct}%`), `   ${bar(doneN, totalN)}`)
  }
  const badges = p.badges || u.badges
  if (Array.isArray(badges) && badges.length) {
    lines.push('', `🏅 *Badge (${badges.length})*`,
      badges.map(b => bullet(b.name || b.slug || b)).join('\n'))
  }
  if (!lines.some(l => l.startsWith('▸'))) {
    lines.push('Belum ada progres tercatat.',
      'Mulai dari `.materi`, baca, lalu kerjakan `.tes`-nya ya.')
  } else {
    lines.push('', bullet('Lanjut belajar: `.materi`'))
  }
  return card('Progres Belajar AKSPEN', lines.join('\n'))
}

// Jawaban chat biasa: A/B/C/D atau 1-4 -> indeks 0-based.
// Return indeks, 'invalid' (satu huruf/angka tapi di luar pilihan),
// atau null (bukan jawaban, abaikan — chat grup biasa).
export function parseAnswer(text, optionCount) {
  const t = String(text || '').trim()
  if (/^[a-z]$/i.test(t)) {
    const idx = t.toUpperCase().charCodeAt(0) - 65
    return idx < optionCount ? idx : 'invalid'
  }
  if (/^[0-9]$/.test(t)) {
    const idx = Number(t) - 1
    return idx >= 0 && idx < optionCount ? idx : 'invalid'
  }
  return null
}

const normalizeQuestions = (quiz) => (quiz?.questions || [])
  .map(q => ({
    question: String(q.question || q.prompt || q.text || '').trim(),
    options: (q.options || q.choices || []).map(o =>
      String(typeof o === 'string' ? o : (o.text || o.label || '')).trim()),
  }))
  .filter(q => q.question && q.options.length >= 2)

// ---- Mesin belajar (state per pengirim) ----

export function createBelajar(deps = {}) {
  const api = deps.api || botApi
  const fetchList = deps.listMaterials || listMaterials
  const fetchMaterial = deps.getMaterial || getMaterial
  const now = deps.now || Date.now
  const lists = new Map() // sender -> [slug,...] daftar .materi terakhir
  const readings = new Map() // sender -> {slug,title,sections,index,at}
  const quizzes = new Map() // sender -> {chat,slug,title,questions,index,answers,sessionId,passScore,at}
  const linkAttempts = new Map() // phone -> [epoch,...] maks 3/jam
  let listCache = { at: 0, rows: null }

  const keyOf = (m) => phoneOf(m.sender) || String(m.sender || m.chat)
  const fresh = (s) => s && now() - s.at < STATE_TTL

  async function materials() {
    if (listCache.rows && now() - listCache.at < 5 * 60 * 1000) return listCache.rows
    const rows = await fetchList()
    listCache = { at: now(), rows }
    return rows
  }

  // Nomor = posisi di daftar .materi terakhir pengirim (atau daftar
  // penuh bila belum pernah .materi); selain itu dianggap slug.
  async function resolveRef(m, ref) {
    const rows = await materials()
    const t = String(ref || '').trim().toLowerCase()
    if (/^\d+$/.test(t)) {
      const slugs = lists.get(keyOf(m)) || rows.map(r => r.slug)
      const slug = slugs[Number(t) - 1]
      return rows.find(r => r.slug === slug) || null
    }
    return rows.find(r => r.slug === t) || { slug: t, title: t }
  }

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
      if (cmd === 'materi') {
        const rows = filterMaterials(await materials(), arg)
        const shown = rows.slice(0, LIST_MAX)
        lists.set(keyOf(m), shown.map(r => r.slug))
        return m.reply(formatMaterialList(shown, { query: arg, total: rows.length }))
      }

      if (cmd === 'baca') {
        if (!arg) return m.reply(usage('Baca Materi', '.baca 1',
          'Nomor dari daftar `.materi`, atau slug materi.'))
        const ref = await resolveRef(m, arg)
        if (!ref) return m.reply(err('Baca Materi',
          'Nomor itu tidak ada di daftar terakhir. Ketik `.materi` dulu ya.'))
        const material = await fetchMaterial(ref.slug)
        if (!material) return m.reply(err('Baca Materi', 'Materinya tidak ditemukan. Cek `.materi`.'))
        const sections = splitSections(material.body || material.content || material.summary || '')
        if (!sections.length) return m.reply(err('Baca Materi',
          `Isi materi *${material.title}* belum tersedia di bot.\nBaca di web: ${AKSPEN_WEB}/materi/${material.slug}`))
        const meta = [material.type_name || material.theme, material.level, material.duration]
          .filter(Boolean).join(' · ')
        const reading = { slug: material.slug, title: material.title, sections, index: 0, meta, at: now() }
        readings.set(keyOf(m), reading)
        return m.reply(formatSection(reading, material.summary || ''))
      }

      if (cmd === 'lanjut') {
        const reading = readings.get(keyOf(m))
        if (!fresh(reading)) {
          readings.delete(keyOf(m))
          return m.reply(err('Baca Materi', 'Belum ada materi yang lagi dibaca.\nMulai dari `.materi`, lalu `.baca <nomor>`.'))
        }
        if (reading.index >= reading.sections.length - 1) {
          return m.reply(card(reading.title,
            `Sudah bagian terakhir.\nKerjakan tesnya: \`.tes ${reading.slug}\`\nMateri lain: \`.materi\``))
        }
        reading.index += 1
        reading.at = now()
        return m.reply(formatSection(reading))
      }

      if (cmd === 'tes') {
        if (!arg) return m.reply(usage('Tes Pemahaman', '.tes 1',
          'Nomor dari daftar `.materi`, atau slug materi. Akun harus tertaut dulu (`.tautkan`).'))
        const phone = needPhone(m)
        if (!phone) return
        const ref = await resolveRef(m, arg)
        if (!ref) return m.reply(err('Tes Pemahaman',
          'Nomor itu tidak ada di daftar terakhir. Ketik `.materi` dulu ya.'))
        const data = await api.quiz(ref.slug, phone)
        const questions = normalizeQuestions(data.quiz)
        if (!data.quiz || !questions.length) {
          return m.reply(err('Tes Pemahaman', `Materi *${ref.title || ref.slug}* belum punya Tes Pemahaman.`))
        }
        const state = {
          chat: m.chat, slug: ref.slug, title: ref.title || ref.slug,
          questions, index: 0, answers: [],
          sessionId: data.session_id || '', passScore: data.quiz.pass_score, at: now(),
        }
        quizzes.set(keyOf(m), state)
        const my = data.my || {}
        const intro = [
          `${questions.length} soal${state.passScore != null ? ` · lulus minimal ${state.passScore}` : ''}. Jawab satu-satu pakai huruf/angka (A atau 1).`,
          my.passed
            ? `Kamu sudah pernah lulus tes ini (skor terbaik ${my.best_score ?? '-'}). Kerjakan lagi buat latihan, hasil terbaik tetap tercatat.`
            : (my.attempts ? `Percobaan sebelumnya: ${my.attempts}x, skor terbaik ${my.best_score ?? '-'}.` : ''),
        ].filter(Boolean).join('\n')
        return m.reply(formatQuestion(state, intro))
      }

      if (cmd === 'batal') {
        const had = quizzes.delete(keyOf(m)) | readings.delete(keyOf(m))
        return m.reply(card('Rinara-MD', had
          ? 'Oke, tes/bacaan dibatalkan. Mulai lagi dari `.materi`.'
          : 'Tidak ada tes/bacaan yang lagi jalan.'))
      }

      if (cmd === 'tautkan') {
        if (m.isGroup) return m.reply(err('Tautkan Akun',
          'Tautkan lewat chat pribadi bot ya, jangan di grup. Ada password soalnya.'))
        const data = parseTautkan(arg)
        if (!data) return m.reply(card('Tautkan Akun AKSPEN', [
          'Hubungkan nomor WA ini ke akun web AKSPEN kamu,',
          'biar tes & progres tercatat ke akun yang sama.',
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
          `Nomor WA ini sekarang terhubung ke *${u.full_name || u.display_name || u.username || data.email}*.\n\nCek akun: \`.akunku\` · Progres: \`.progres\` · Tes: \`.materi\` lalu \`.tes <nomor>\`\n\n⚠️ Hapus pesan password kamu di chat ini ya.`))
      }

      if (cmd === 'akunku' || cmd === 'putuskan') {
        if (m.isGroup) return m.reply(err('Akun AKSPEN',
          'Cek/putuskan akun lewat chat pribadi bot ya, biar data akunmu tidak kelihatan grup.'))
        const phone = needPhone(m)
        if (!phone) return
        if (cmd === 'akunku') return m.reply(formatAccount(await api.me(phone), phone))
        await api.unlink(phone)
        quizzes.delete(keyOf(m))
        return m.reply(ok('Tautan Diputus',
          'Nomor WA ini tidak lagi terhubung ke akun AKSPEN.\nProgres di web tetap aman. Tautkan lagi kapan pun pakai `.tautkan`.'))
      }

      if (cmd === 'progres') {
        const phone = needPhone(m)
        if (!phone) return
        return m.reply(formatProgress(await api.me(phone)))
      }
    } catch (e) {
      if (e instanceof BotApiError) return m.reply(err('AKSPEN', e.message))
      console.error(`[rinara] belajar ${cmd} gagal:`, e.message)
      return m.reply(err('AKSPEN', 'Ada gangguan menghubungi web AKSPEN. Coba lagi sebentar ya.'))
    }
  }

  // Jawaban tes lewat chat biasa (tanpa prefix). Return true bila
  // pesan ditangani sebagai jawaban/batal, false bila chat biasa.
  async function handleAnswer(m) {
    const state = quizzes.get(keyOf(m))
    if (!state) return false
    if (!fresh(state)) { quizzes.delete(keyOf(m)); return false }
    if (m.chat !== state.chat) return false // jawab di chat tempat tes dimulai
    const t = String(m.text || '').trim()
    if (/^batal$/i.test(t)) {
      quizzes.delete(keyOf(m))
      await m.reply(card('Tes Pemahaman', 'Tes dibatalkan. Mulai lagi pakai `.tes <nomor>`.'))
      return true
    }
    const answer = parseAnswer(t, state.questions[state.index].options.length)
    if (answer === null) return false
    if (answer === 'invalid') {
      const n = state.questions[state.index].options.length
      await m.reply(err('Tes Pemahaman',
        `Pilihannya A-${LETTERS[n - 1]} atau 1-${n} ya. Soal ${state.index + 1} belum terjawab.`))
      return true
    }
    state.answers.push(answer)
    state.index += 1
    state.at = now()
    if (state.index < state.questions.length) {
      await m.reply(formatQuestion(state))
      return true
    }
    quizzes.delete(keyOf(m))
    const phone = phoneOf(m.sender)
    try {
      const result = await api.submitQuiz(state.slug, phone, state.answers, state.sessionId)
      await m.reply(formatQuizResult(result, state))
    } catch (e) {
      const msg = e instanceof BotApiError ? e.message
        : 'Hasil tes gagal dikirim ke server. Coba lagi pakai `.tes`.'
      console.error('[rinara] submit tes gagal:', e.code || e.message)
      await m.reply(err('Tes Pemahaman', msg))
    }
    return true
  }

  return { handleCommand, handleAnswer, _state: { lists, readings, quizzes } }
}

// Singleton dipakai plugin + handler (jawaban chat biasa).
export const belajar = createBelajar()

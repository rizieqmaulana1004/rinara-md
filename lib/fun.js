// Fitur fun/game Rinara-MD — 100% lokal, tanpa API luar/dependency.
// Referensi gaya bot premium (PREM18) tapi versi aman: tanpa NSFW,
// stalk, spam, judi uang, atau konten berbahaya. Semua data di file
// ini; sesi game disimpan di memori dengan masa kedaluwarsa.

export const SESSION_TTL = 5 * 60 * 1000 // 5 menit tanpa aktivitas

// ---------- util acak (rng bisa disuntik buat test) ----------
export const mulberry32 = (seed) => () => {
  seed |= 0; seed = seed + 0x6D2B79F5 | 0
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
  return ((t ^ t >>> 14) >>> 0) / 4294967296
}
export const pick = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)]
export const randInt = (min, max, rng = Math.random) =>
  min + Math.floor(rng() * (max - min + 1))
export const shuffle = (arr, rng = Math.random) => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Persen deterministik dari seed (orang + kategori + tanggal): hasil
// cek seseorang stabil seharian, besok berubah. Bukan ramalan beneran.
export function hashPercent(seed) {
  let h = 0x811c9dc5
  for (const ch of String(seed)) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) }
  return (h >>> 0) % 101
}

// ---------- cek persen lucu ----------
const tier = (p, list) => list.find(([min]) => p >= min)[1]
export const CHECKS = {
  ganteng: { label: 'Ketampanan', icon: '😎', verdicts: [[90,'Definisi ganteng di kamus pakai fotomu.'],[70,'Gantengnya bukan kaleng-kaleng.'],[50,'Ganteng standar, yang penting pede.'],[30,'Gantengnya lagi loading...'],[0,'Gantengnya sembunyi, tapi hatinya yang utama.']] },
  cantik: { label: 'Kecantikan', icon: '🌸', verdicts: [[90,'Cantiknya sampai bunga ikut iri.'],[70,'Cantik alami, tanpa filter pun jadi.'],[50,'Cantiknya kalem, enak dilihat.'],[30,'Cantiknya tipe yang makin lama makin kelihatan.'],[0,'Kecantikan sejati itu dari dalam, dan itu kamu punya.']] },
  imut: { label: 'Keimutan', icon: '🧸', verdicts: [[90,'Imutnya level bahaya, bikin gemas.'],[70,'Imut banget, hati-hati dicubit pipinya.'],[50,'Imut standar, tetap menggemaskan.'],[30,'Imutnya lagi mode hemat.'],[0,'Bukan imut, tapi keren dengan caramu sendiri.']] },
  keren: { label: 'Kekerenan', icon: '🔥', verdicts: [[90,'Kerennya sampai AC kalah dingin.'],[70,'Aura kerennya terasa dari jauh.'],[50,'Keren, tinggal tambah pede dikit.'],[30,'Kerennya masih dalam proses.'],[0,'Keren itu soal sikap, bukan angka.']] },
  pinter: { label: 'Kepintaran', icon: '🧠', verdicts: [[90,'Otaknya encer, ensiklopedia berjalan.'],[70,'Pinter, tinggal diasah terus.'],[50,'Pinter rata-rata, rajin belajar ya.'],[30,'Pinternya lagi cuti sebentar.'],[0,'Semua orang pinter di bidangnya masing-masing.']] },
  rajin: { label: 'Kerajinan', icon: '📚', verdicts: [[90,'Rajinnya juara, tugas selesai sebelum deadline.'],[70,'Rajin, contoh yang baik buat grup ini.'],[50,'Rajin kalau lagi mood.'],[30,'Rajinnya musiman.'],[0,'Rajinnya masih di dalam selimut.']] },
  hoki: { label: 'Keberuntungan', icon: '🍀', verdicts: [[90,'Hokinya lagi deras, manfaatkan hari ini!'],[70,'Hari baik buat coba hal baru.'],[50,'Hoki standar, tetap usaha ya.'],[30,'Hati-hati, jangan ambil risiko besar hari ini.'],[0,'Hoki lagi libur, tapi usaha tidak pernah bohong.']] },
  bucin: { label: 'Kebucinan', icon: '💘', verdicts: [[90,'Bucin level dewa, dunia milik berdua.'],[70,'Bucin terdeteksi, tetap jaga diri ya.'],[50,'Bucin tipis-tipis, masih aman.'],[30,'Hampir kebal bucin.'],[0,'Anti bucin, fokus masa depan.']] },
  jomblo: { label: 'Kejombloan', icon: '🗿', verdicts: [[90,'Jomblo premium, bebas merdeka.'],[70,'Jomblo tapi bahagia, itu yang penting.'],[50,'Setengah jomblo, setengah berharap.'],[30,'Ada yang lagi mendekat nih kayaknya.'],[0,'Sudah tidak jomblo lagi sepertinya.']] },
  setia: { label: 'Kesetiaan', icon: '🤝', verdicts: [[90,'Setianya tidak perlu diragukan.'],[70,'Setia, pasanganmu beruntung.'],[50,'Setia selama tidak ada godaan besar.'],[30,'Kesetiaannya perlu dibuktikan lagi.'],[0,'Hmm, jangan main-main dengan hati orang ya.']] },
  baik: { label: 'Kebaikan Hati', icon: '💛', verdicts: [[90,'Hatinya selembut kapas, semua sayang.'],[70,'Baik hati, suka menolong.'],[50,'Baik, kadang-kadang jutek dikit.'],[30,'Baiknya lagi disembunyikan.'],[0,'Yuk mulai hari ini jadi lebih baik.']] },
  kaya: { label: 'Kekayaan', icon: '💰', verdicts: [[90,'Calon sultan, dompetnya tebal.'],[70,'Rezekinya lancar, alhamdulillah.'],[50,'Cukup, yang penting berkah.'],[30,'Dompet lagi diet, semangat nabung.'],[0,'Kaya hati itu yang paling mahal.']] },
  sultan: { label: 'Kesultanan', icon: '👑', verdicts: [[90,'Sultan beneran, traktir dong!'],[70,'Aura sultannya terasa.'],[50,'Sultan magang.'],[30,'Sultan dalam mimpi dulu.'],[0,'Rakyat jelata yang bahagia.']] },
  gabut: { label: 'Kegabutan', icon: '🥱', verdicts: [[90,'Gabut parah, mending baca materi di web AKSPEN.'],[70,'Gabut terdeteksi, cari kegiatan yuk.'],[50,'Gabut tipis, masih produktif.'],[30,'Sibuk tapi santai.'],[0,'Tidak gabut sama sekali, salut!']] },
  wibu: { label: 'Kewibuan', icon: '🎌', verdicts: [[90,'Wibu sejati, hafal semua opening anime.'],[70,'Wibu akut, waifu-nya banyak.'],[50,'Wibu santai, nonton seperlunya.'],[30,'Baru kenal anime kemarin.'],[0,'Bukan wibu, tapi tetap teman kita.']] },
  nolep: { label: 'Kenolepan', icon: '🏠', verdicts: [[90,'Nolep legend, kamar adalah istana.'],[70,'Betah di rumah, keluar cuma kalau perlu.'],[50,'Seimbang antara rumah dan luar.'],[30,'Anak nongkrong sejati.'],[0,'Tidak bisa diam di rumah.']] },
}
export function checkResult(cmd, seed) {
  const c = CHECKS[cmd]
  if (!c) return null
  const percent = hashPercent(`${cmd}:${seed}`)
  return { ...c, percent, verdict: tier(percent, c.verdicts) }
}
// Kecocokan dua nama/orang: urutan tidak berpengaruh.
export function matchPercent(a, b, day = '') {
  const [x, y] = [String(a).toLowerCase().trim(), String(b).toLowerCase().trim()].sort()
  return hashPercent(`jodoh:${x}:${y}:${day}`)
}
export const matchVerdict = (p) => tier(p, [
  [90, 'Cocok banget! Kayak ditakdirkan. 💞'], [70, 'Cocok, tinggal saling pengertian.'],
  [50, 'Lumayan cocok, perlu usaha dari dua pihak.'], [30, 'Kurang cocok, tapi cinta bisa tumbuh.'],
  [0, 'Hmm, mungkin lebih cocok jadi teman baik.'],
])

// ---------- suit / dadu / koin / slot / bola8 ----------
export const SUIT = { batu: '✊', gunting: '✌️', kertas: '✋' }
const BEATS = { batu: 'gunting', gunting: 'kertas', kertas: 'batu' }
export function suitResult(player, bot) {
  if (!SUIT[player] || !SUIT[bot]) return null
  if (player === bot) return 'seri'
  return BEATS[player] === bot ? 'menang' : 'kalah'
}
export const rollDice = (sides = 6, rng = Math.random) => randInt(1, sides, rng)
export const flipCoin = (rng = Math.random) => (rng() < 0.5 ? 'Angka' : 'Gambar')
const SLOT_ICONS = ['🍒', '🍋', '🍇', '⭐', '🔔', '💎', '7️⃣']
export function slotSpin(rng = Math.random) {
  const reels = [pick(SLOT_ICONS, rng), pick(SLOT_ICONS, rng), pick(SLOT_ICONS, rng)]
  const kind = reels[0] === reels[1] && reels[1] === reels[2] ? 'jackpot'
    : (reels[0] === reels[1] || reels[1] === reels[2] || reels[0] === reels[2]) ? 'pair' : 'zonk'
  return { reels, kind }
}
const EIGHT_BALL = [
  'Iya, jelas banget.', 'Sepertinya iya.', 'Kemungkinan besar iya.', 'Tanda-tandanya bagus.',
  'Hmm, belum bisa dipastikan.', 'Coba tanya lagi nanti.', 'Fokus dulu, baru tanya lagi.',
  'Kayaknya tidak.', 'Jangan terlalu berharap.', 'Sangat meragukan.', 'Pasti! Gas saja.',
  'Menurutku iya, tapi tetap hati-hati.',
]
export const eightBall = (rng = Math.random) => pick(EIGHT_BALL, rng)
export const yesNo = (rng = Math.random) => pick(
  ['Iya dong! ✅', 'Tidak. ❌', 'Kayaknya iya...', 'Kayaknya tidak...', 'Mungkin, tergantung usahamu.'], rng)

// ---------- tic-tac-toe ----------
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
export function tttWinner(board) {
  for (const [a, b, c] of LINES)
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a]
  return board.every(Boolean) ? 'seri' : null
}
export function createTTT(x, o, { vsBot = false, now = Date.now() } = {}) {
  return { board: Array(9).fill(null), players: { X: x, O: o }, turn: 'X',
    vsBot, status: vsBot ? 'main' : 'menunggu', winner: null, expiresAt: now + SESSION_TTL }
}
// pos 1-9. Return {ok} atau {ok:false, reason}.
export function tttMove(game, player, pos, now = Date.now()) {
  if (game.status !== 'main') return { ok: false, reason: 'belum-mulai' }
  const mark = game.players.X === player ? 'X' : game.players.O === player ? 'O' : null
  if (!mark) return { ok: false, reason: 'bukan-pemain' }
  if (game.turn !== mark) return { ok: false, reason: 'bukan-giliran' }
  const i = pos - 1
  if (i < 0 || i > 8) return { ok: false, reason: 'posisi' }
  if (game.board[i]) return { ok: false, reason: 'terisi' }
  game.board[i] = mark
  game.winner = tttWinner(game.board)
  if (game.winner) game.status = 'selesai'
  else game.turn = mark === 'X' ? 'O' : 'X'
  game.expiresAt = now + SESSION_TTL
  return { ok: true, mark }
}
// Bot sederhana: menang > blok > tengah > sudut > acak.
export function botMove(board, mark = 'O', rng = Math.random) {
  const empty = board.map((v, i) => v ? null : i).filter(v => v !== null)
  if (!empty.length) return null
  const foe = mark === 'X' ? 'O' : 'X'
  const findWin = (m) => empty.find(i => {
    const b = [...board]; b[i] = m; return tttWinner(b) === m
  })
  const win = findWin(mark); if (win !== undefined) return win + 1
  const block = findWin(foe); if (block !== undefined) return block + 1
  if (!board[4]) return 5
  const corners = empty.filter(i => [0, 2, 6, 8].includes(i))
  return (corners.length ? pick(corners, rng) : pick(empty, rng)) + 1
}
export const renderBoard = (board) => {
  const cell = (v, i) => v === 'X' ? '❌' : v === 'O' ? '⭕' : `${i + 1}️⃣`
  return [0, 3, 6].map(r => board.slice(r, r + 3).map((v, j) => cell(v, r + j)).join('')).join('\n')
}

// ---------- tebak angka ----------
export function createGuessNumber(rng = Math.random, now = Date.now()) {
  return { answer: randInt(1, 100, rng), attempts: 0, maxAttempts: 7,
    status: 'main', expiresAt: now + SESSION_TTL }
}
export function guessNumber(game, n, now = Date.now()) {
  if (game.status !== 'main') return { ok: false, reason: 'selesai' }
  if (!Number.isInteger(n) || n < 1 || n > 100) return { ok: false, reason: 'range' }
  game.attempts++
  game.expiresAt = now + SESSION_TTL
  if (n === game.answer) { game.status = 'menang'; return { ok: true, result: 'tepat' } }
  if (game.attempts >= game.maxAttempts) { game.status = 'kalah'; return { ok: true, result: 'habis' } }
  return { ok: true, result: n < game.answer ? 'kurang' : 'lebih',
    sisa: game.maxAttempts - game.attempts }
}

// ---------- tebak kata (tema sastra/bahasa) ----------
export const WORDS = [
  { kata: 'pantun', clue: 'Puisi lama bersajak a-b-a-b, ada sampiran dan isi.' },
  { kata: 'metafora', clue: 'Majas perbandingan langsung tanpa kata "seperti".' },
  { kata: 'protagonis', clue: 'Tokoh utama dalam sebuah cerita.' },
  { kata: 'antagonis', clue: 'Tokoh yang berlawanan dengan tokoh utama.' },
  { kata: 'sinopsis', clue: 'Ringkasan singkat isi sebuah karya.' },
  { kata: 'dialog', clue: 'Percakapan antar tokoh dalam cerita.' },
  { kata: 'narasi', clue: 'Jenis teks yang menceritakan rangkaian peristiwa.' },
  { kata: 'deskripsi', clue: 'Teks yang menggambarkan objek secara rinci.' },
  { kata: 'hiperbola', clue: 'Majas yang melebih-lebihkan.' },
  { kata: 'personifikasi', clue: 'Majas yang membuat benda mati seolah hidup.' },
  { kata: 'klimaks', clue: 'Puncak ketegangan dalam alur cerita.' },
  { kata: 'epilog', clue: 'Bagian penutup di akhir karya sastra.' },
  { kata: 'prolog', clue: 'Bagian pembuka sebelum cerita dimulai.' },
  { kata: 'konflik', clue: 'Pertentangan yang menggerakkan cerita.' },
  { kata: 'amanat', clue: 'Pesan moral yang ingin disampaikan penulis.' },
  { kata: 'sajak', clue: 'Karya sastra berbentuk puisi bebas.' },
  { kata: 'dongeng', clue: 'Cerita khayalan yang tidak benar-benar terjadi.' },
  { kata: 'fabel', clue: 'Cerita dengan tokoh hewan yang berperilaku seperti manusia.' },
  { kata: 'legenda', clue: 'Cerita asal-usul suatu tempat atau peristiwa.' },
  { kata: 'peribahasa', clue: 'Ungkapan tetap yang mengandung nasihat.' },
]
export function scramble(word, rng = Math.random) {
  let s = shuffle([...word], rng).join('')
  if (s === word && word.length > 2) s = scramble(word, rng)
  return s
}
export function createWordGame(rng = Math.random, now = Date.now()) {
  const w = pick(WORDS, rng)
  return { ...w, acak: scramble(w.kata, rng), attempts: 0, hints: 0,
    status: 'main', expiresAt: now + SESSION_TTL }
}
export function guessWord(game, text, now = Date.now()) {
  if (game.status !== 'main') return { ok: false, reason: 'selesai' }
  game.attempts++; game.expiresAt = now + SESSION_TTL
  const benar = String(text).toLowerCase().trim() === game.kata
  if (benar) game.status = 'menang'
  return { ok: true, benar }
}
export const wordHint = (game) =>
  game.kata.split('').map((c, i) => i < game.hints ? c.toUpperCase() : '＿').join(' ')

// ---------- kuis sastra & teka-teki ----------
export const QUIZ = [
  { q: 'Siapa penulis novel "Laskar Pelangi"?', options: ['Andrea Hirata', 'Tere Liye', 'Pramoedya Ananta Toer', 'Dewi Lestari'], answer: 0 },
  { q: 'Puisi lama yang tiap baitnya 4 baris bersajak a-b-a-b disebut...', options: ['Gurindam', 'Pantun', 'Syair', 'Karmina'], answer: 1 },
  { q: '"Aku ini binatang jalang" adalah larik terkenal karya...', options: ['W.S. Rendra', 'Sapardi Djoko Damono', 'Chairil Anwar', 'Sutardji Calzoum Bachri'], answer: 2 },
  { q: 'Majas "waktu adalah uang" termasuk...', options: ['Simile', 'Metafora', 'Hiperbola', 'Ironis'], answer: 1 },
  { q: 'Novel "Bumi Manusia" ditulis oleh...', options: ['Mochtar Lubis', 'Armijn Pane', 'Pramoedya Ananta Toer', 'Hamka'], answer: 2 },
  { q: 'Cerita dengan tokoh hewan yang bertingkah seperti manusia disebut...', options: ['Legenda', 'Mite', 'Fabel', 'Sage'], answer: 2 },
  { q: 'Bagian cerita yang memperkenalkan tokoh dan latar disebut...', options: ['Klimaks', 'Orientasi', 'Resolusi', 'Koda'], answer: 1 },
  { q: 'Kata "perpustakaan" kata dasarnya adalah...', options: ['Pustaka', 'Perpus', 'Takaan', 'Pusta'], answer: 0 },
  { q: 'Siapa penulis "Hujan Bulan Juni"?', options: ['Sapardi Djoko Damono', 'Goenawan Mohamad', 'Taufiq Ismail', 'Rendra'], answer: 0 },
  { q: 'Syair berasal dari sastra...', options: ['Jawa', 'Melayu', 'Sunda', 'Bali'], answer: 1 },
  { q: 'Kalimat "Ibu memasak nasi" pola kalimatnya...', options: ['S-P-O', 'S-P-K', 'P-S-O', 'S-K-P'], answer: 0 },
  { q: 'Tokoh yang menjadi lawan tokoh utama disebut...', options: ['Protagonis', 'Tritagonis', 'Antagonis', 'Figuran'], answer: 2 },
]
export function createQuiz(rng = Math.random, now = Date.now()) {
  const item = pick(QUIZ, rng)
  return { ...item, status: 'main', expiresAt: now + SESSION_TTL }
}
export const RIDDLES = [
  { q: 'Apa yang selalu naik tapi tidak pernah turun?', a: 'umur' },
  { q: 'Punya leher tapi tidak punya kepala, apakah itu?', a: 'botol' },
  { q: 'Semakin diisi semakin ringan, apakah itu?', a: 'balon' },
  { q: 'Apa yang punya banyak kunci tapi tidak bisa membuka pintu?', a: 'piano' },
  { q: 'Dikejar tidak lari, ditangkap tidak melawan, apakah itu?', a: 'bayangan' },
  { q: 'Apa yang berjalan tanpa kaki dan menangis tanpa mata?', a: 'awan' },
  { q: 'Punya gigi tapi tidak bisa menggigit, apakah itu?', a: 'sisir' },
  { q: 'Apa yang semakin kering semakin basah?', a: 'handuk' },
  { q: 'Kota apa yang tidak punya penduduk?', a: 'kota mati' },
  { q: 'Apa yang ada di tengah-tengah Jakarta?', a: 'huruf r' },
  { q: 'Punya mata tapi tidak bisa melihat, apakah itu?', a: 'jarum' },
  { q: 'Apa yang bisa dipegang tapi tidak bisa disentuh?', a: 'janji' },
]
export function createRiddle(rng = Math.random, now = Date.now()) {
  const item = pick(RIDDLES, rng)
  return { ...item, attempts: 0, status: 'main', expiresAt: now + SESSION_TTL }
}

// ---------- truth / dare (aman, ramah semua umur) ----------
export const TRUTHS = [
  'Apa buku terakhir yang kamu baca sampai selesai?',
  'Kalau bisa punya satu kekuatan super, kamu pilih apa?',
  'Apa makanan yang tidak akan pernah kamu tolak?',
  'Siapa tokoh fiksi favoritmu dan kenapa?',
  'Apa kebiasaan kecilmu yang paling kamu banggakan?',
  'Kalau bisa liburan ke mana saja besok, kamu ke mana?',
  'Apa lagu yang akhir-akhir ini sering kamu putar ulang?',
  'Apa hal paling lucu yang pernah terjadi di sekolah/kerja?',
  'Kalau bisa makan malam bareng penulis mana pun, siapa?',
  'Apa mimpi masa kecilmu yang masih kamu ingat?',
  'Pelajaran apa yang dulu paling kamu sukai?',
  'Apa film yang bisa kamu tonton berkali-kali tanpa bosan?',
  'Kalau jadi tokoh novel, kamu mau jadi tokoh seperti apa?',
  'Apa pencapaian kecil minggu ini yang bikin kamu senang?',
  'Hewan apa yang menurutmu paling mirip kepribadianmu?',
  'Apa satu hal yang ingin kamu pelajari tahun ini?',
]
export const DARES = [
  'Kirim stiker paling lucu yang kamu punya ke grup ini.',
  'Tulis pantun 4 baris tentang grup ini sekarang juga.',
  'Ganti nama panggilanmu di grup jadi nama tokoh novel selama 1 jam (kalau bisa).',
  'Kirim voice note membaca satu bait puisi bebas.',
  'Ceritakan lelucon terburuk yang kamu tahu.',
  'Tulis kalimat dengan semua kata berawalan huruf S.',
  'Kirim foto benda paling unik di dekatmu.',
  'Ucapkan terima kasih ke satu member grup dengan gaya puitis.',
  'Tulis judul novel khayalan tentang hidupmu.',
  'Kirim emoji yang menggambarkan harimu, tanpa kata-kata.',
  'Baca keras-keras (voice note) tongue twister: "Kuku kaki kakekku kaku-kaku".',
  'Tulis satu kalimat motivasi buat member yang chat setelahmu.',
  'Sebutkan 5 judul buku dalam 30 detik (ketik secepatnya).',
  'Kirim gambar/foto langit dari tempatmu sekarang.',
  'Tulis kata "semangat" dengan gaya huruf paling kreatif.',
  'Puji admin grup dengan satu kalimat tanpa kata "baik".',
]

// ---------- quote / fakta / pantun / sajak / joke / pujian ----------
export const QUOTES = [
  'Menulis adalah cara paling sunyi untuk berteriak. — Rinara',
  'Buku yang bagus tidak selesai saat halaman terakhir, ia tinggal di kepala pembacanya.',
  'Setiap penulis hebat pernah jadi pemula yang berani mulai.',
  'Kata-kata yang jujur selalu menemukan pembacanya.',
  'Jangan menunggu inspirasi; tulis dulu, inspirasi menyusul di tengah jalan.',
  'Membaca adalah bepergian tanpa berpindah tempat.',
  'Satu halaman sehari lebih baik daripada seratus halaman yang hanya direncanakan.',
  'Cerita yang baik lahir dari keberanian untuk jujur.',
  'Imajinasi adalah perpustakaan tanpa dinding.',
  'Kegagalan adalah draf pertama dari keberhasilan.',
  'Bahasa adalah rumah bagi pikiran; rawatlah ia.',
  'Tokoh yang hidup lahir dari penulis yang berani mengenal dirinya.',
  'Tidak ada tulisan yang sia-sia, yang ada hanya tulisan yang belum selesai.',
  'Waktu membaca tidak pernah terbuang.',
  'Setiap orang punya cerita; tidak semua berani menuliskannya. Jadilah yang berani.',
  'Puisi adalah cara hati berbicara ketika logika kehabisan kata.',
]
export const FACTS = [
  'Gurita punya tiga jantung dan darahnya berwarna biru.',
  'Madu tidak pernah basi; madu berusia 3.000 tahun di makam Mesir kuno masih bisa dimakan.',
  'Bahasa Indonesia punya lebih dari 127.000 kata dalam KBBI.',
  'Kupu-kupu merasakan rasa dengan kakinya.',
  'Pohon tertua di dunia berusia lebih dari 4.800 tahun.',
  'Otak manusia menghasilkan listrik cukup untuk menyalakan lampu kecil.',
  'Indonesia punya lebih dari 700 bahasa daerah.',
  'Sidik lidah setiap orang berbeda, seperti sidik jari.',
  'Buku terpanjang di dunia, "In Search of Lost Time", berisi sekitar 1,2 juta kata.',
  'Hiu sudah ada sebelum pohon; mereka hidup sejak 400 juta tahun lalu.',
  'Kata "robot" berasal dari bahasa Ceko "robota" yang berarti kerja paksa.',
  'Air panas bisa membeku lebih cepat daripada air dingin (efek Mpemba).',
  'Perpustakaan terbesar di dunia adalah Library of Congress di Amerika Serikat.',
  'Semut tidak pernah tidur nyenyak; mereka beristirahat dengan tidur singkat berkali-kali.',
  'Huruf "e" adalah huruf yang paling sering dipakai dalam bahasa Inggris dan Indonesia.',
  'Koala punya sidik jari yang sangat mirip dengan manusia.',
]
export const PANTUN = [
  'Pergi ke pasar membeli pepaya,\nPepaya manis dibelah dua.\nKalau kamu rajin membaca,\nIlmu bertambah hati pun ceria.',
  'Burung merpati terbang ke awan,\nHinggap sebentar di pohon jati.\nRajin menulis setiap pekan,\nKelak karyamu dikenal negeri.',
  'Anak ayam turun sepuluh,\nMati satu tinggal sembilan.\nJangan menyerah jangan mengeluh,\nSemangat terus kejar impian.',
  'Beli kain di toko seberang,\nKainnya halus berwarna biru.\nSenyum manis hatipun senang,\nMelihat kamu sehat selalu.',
  'Pohon mangga di tepi jalan,\nBuahnya lebat daunnya rimbun.\nMari kawan jaga pertemanan,\nSaling membantu dengan santun.',
  'Ikan lele di dalam kolam,\nIkan gabus di dalam rawa.\nBelajar tekun siang dan malam,\nAgar tercapai cita-cita.',
  'Ke kota tua naik kereta,\nSinggah sebentar membeli roti.\nGrup ini penuh cerita,\nSemoga kompak sampai nanti.',
  'Bunga melati harum baunya,\nDipetik gadis di pagi hari.\nKalau ilmu ingin bertambahnya,\nRajin membaca setiap hari.',
  'Layangan putus terbang melayang,\nJatuh di sawah dekat pematang.\nHati yang tulus selalu disayang,\nDi mana pun orang senang.',
  'Minum jamu di warung Bu Tini,\nJamu kunyit asam rasanya.\nSelamat pagi untuk hari ini,\nSemoga lancar semua urusannya.',
  'Anak kucing bermain benang,\nBenangnya kusut di atas tikar.\nKalau hati sedang tak tenang,\nAmbil buku bacalah sebentar.',
  'Jalan-jalan ke kota Blitar,\nPulang membawa buah rambutan.\nMenulis itu memang tak sebentar,\nTapi hasilnya membanggakan.',
]
const SAJAK_OPEN = ['Di tepi senja yang perlahan redup,', 'Ketika hujan mengetuk jendela,', 'Di antara halaman buku yang terbuka,', 'Saat fajar menyentuh ujung daun,', 'Di lorong waktu yang sunyi,', 'Ketika bintang mulai berani muncul,']
const SAJAK_MID = ['aku menemukan namamu di sela kata,', 'rindu berjalan tanpa suara,', 'harapan kecil tumbuh diam-diam,', 'kenangan duduk menemani kopi,', 'hati belajar menyebut sabar,', 'mimpi menulis dirinya sendiri,']
const SAJAK_END = ['dan dunia terasa cukup untuk hari ini.', 'lalu pagi datang membawa janji baru.', 'sebab setiap luka punya musim sembuhnya.', 'dan kita pulang dengan hati yang lebih ringan.', 'karena cinta selalu tahu jalan kembali.', 'hingga kata terakhir pun terasa hangat.']
export const randomSajak = (rng = Math.random) =>
  [pick(SAJAK_OPEN, rng), pick(SAJAK_MID, rng), pick(SAJAK_END, rng)].join('\n')
export const JOKES = [
  'Kenapa buku matematika selalu sedih? Karena isinya penuh masalah.',
  'Apa bedanya kucing dan kucring? Kucing kakinya empat, kucring... bunyi bel sepeda.',
  'Kenapa penulis tidak pernah kesepian? Karena selalu ditemani tokoh-tokohnya.',
  'Ikan apa yang bisa terbang? Ikan lele-lah... eh, lelawar.',
  'Kenapa perpustakaan paling tinggi bangunannya? Karena punya banyak cerita.',
  'Apa bahasa Inggrisnya keramas? Ketombe continued.',
  'Kenapa komputer kedinginan? Karena lupa menutup Windows.',
  'Hewan apa yang paling tidak sopan? Kutu, karena menginjak kepala orang.',
  'Kenapa matahari tenggelam? Karena tidak bisa berenang.',
  'Apa yang dikatakan satu dinding ke dinding lain? Sampai jumpa di pojok.',
  'Kenapa pensil tidak pernah menang lomba lari? Karena selalu patah semangat.',
  'Buah apa yang paling durhaka? Buah malaka... eh, buah yang melawan orang tua: melawa-n.',
]
export const PRAISES = [
  'Senyummu hari ini bisa mengalahkan matahari pagi. ☀️',
  'Kamu itu tipe orang yang bikin grup jadi hidup.',
  'Cara berpikirmu selalu punya sudut pandang yang segar.',
  'Kehadiranmu saja sudah bikin suasana lebih baik.',
  'Kamu lebih kuat dari yang kamu kira, serius.',
  'Selera humormu itu aset langka.',
  'Kamu pantas dapat hari sebaik hatimu.',
  'Dunia butuh lebih banyak orang sepertimu.',
  'Kamu itu bukti bahwa orang baik masih banyak.',
  'Semangatmu menular ke orang-orang di sekitarmu.',
]
export const SPIRITS = [
  'Pelan-pelan saja, yang penting terus jalan. Kamu bisa! 💪',
  'Hari berat bukan berarti hidupmu berat selamanya.',
  'Istirahat itu bukan menyerah, itu strategi.',
  'Satu langkah kecil hari ini tetaplah kemajuan.',
  'Kamu sudah sejauh ini, jangan berhenti sekarang.',
  'Gagal itu data, bukan vonis. Coba lagi dengan cara baru.',
  'Versi terbaik dirimu sedang menunggu di depan sana.',
  'Tidak apa-apa belum hebat, yang penting tidak berhenti.',
]

// ---------- nama bayi ----------
export const BABY_NAMES = {
  laki: [
    ['Arka', 'matahari, cahaya'], ['Bima', 'kuat dan berani'], ['Cakra', 'roda kehidupan'],
    ['Damar', 'pelita, penerang'], ['Erlangga', 'gagah perkasa'], ['Fajar', 'cahaya pagi'],
    ['Galih', 'hati yang teguh'], ['Haidar', 'singa yang berani'], ['Irfan', 'bijaksana'],
    ['Javas', 'pemuda yang ceria'], ['Kian', 'anugerah yang agung'], ['Langit', 'luas dan bebas'],
    ['Mahesa', 'agung dan mulia'], ['Nara', 'manusia yang bijak'], ['Oscar', 'tombak dewa'],
    ['Pranaja', 'anak yang berbakti'], ['Raka', 'bulan purnama'], ['Sagara', 'samudra luas'],
    ['Tirta', 'air suci'], ['Umar', 'panjang umur'], ['Vino', 'anggur, kegembiraan'],
    ['Wira', 'pahlawan'], ['Yusuf', 'bertambah dalam kebaikan'], ['Zayn', 'keindahan'],
  ],
  perempuan: [
    ['Alya', 'langit yang tinggi'], ['Bunga', 'mekar dan indah'], ['Citra', 'gambar yang elok'],
    ['Dewi', 'dewi, mulia'], ['Elina', 'cahaya yang terang'], ['Farah', 'kegembiraan'],
    ['Gita', 'lagu, nyanyian'], ['Hana', 'bunga (Jepang)'], ['Intan', 'permata berharga'],
    ['Jasmine', 'melati yang harum'], ['Kirana', 'sinar yang cantik'], ['Laras', 'selaras dan lembut'],
    ['Mentari', 'matahari pagi'], ['Nabila', 'mulia dan cerdas'], ['Olivia', 'pohon zaitun, damai'],
    ['Putri', 'anak perempuan raja'], ['Rania', 'ratu yang anggun'], ['Salsabila', 'mata air surga'],
    ['Tiara', 'mahkota'], ['Utami', 'yang paling utama'], ['Vania', 'anugerah Tuhan'],
    ['Wulan', 'bulan'], ['Yasmin', 'melati'], ['Zahra', 'bunga yang bersinar'],
  ],
}
export function babyName(gender, rng = Math.random, initial = '') {
  const list = BABY_NAMES[gender] || [...BABY_NAMES.laki, ...BABY_NAMES.perempuan]
  const filtered = initial
    ? list.filter(([n]) => n.toLowerCase().startsWith(initial.toLowerCase()))
    : list
  if (!filtered.length) return null
  const [nama, arti] = pick(filtered, rng)
  return { nama, arti }
}

// ---------- zodiak & shio (hiburan) ----------
const ZODIAC = [
  ['Capricorn', '♑', 19, 'Kambing gunung yang tekun; hari ini cocok menyelesaikan tugas tertunda.'],
  ['Aquarius', '♒', 18, 'Pembawa air yang visioner; ide barumu layak dicoba.'],
  ['Pisces', '♓', 20, 'Ikan yang penuh empati; dengarkan intuisimu hari ini.'],
  ['Aries', '♈', 19, 'Domba jantan pemberani; energi besarmu jangan sampai meledak.'],
  ['Taurus', '♉', 20, 'Banteng yang sabar; rezeki datang dari ketekunan.'],
  ['Gemini', '♊', 20, 'Si kembar yang komunikatif; hari baik buat ngobrol dan negosiasi.'],
  ['Cancer', '♋', 22, 'Kepiting yang penyayang; keluarga adalah sumber kekuatanmu.'],
  ['Leo', '♌', 22, 'Singa yang percaya diri; panggung hari ini milikmu.'],
  ['Virgo', '♍', 22, 'Perawan yang teliti; detail kecil membawamu ke hasil besar.'],
  ['Libra', '♎', 22, 'Timbangan yang adil; jaga keseimbangan kerja dan istirahat.'],
  ['Scorpio', '♏', 21, 'Kalajengking yang intens; fokusmu hari ini sangat tajam.'],
  ['Sagittarius', '♐', 21, 'Pemanah yang optimis; petualangan baru menantimu.'],
  ['Capricorn', '♑', 31, 'Kambing gunung yang tekun; hari ini cocok menyelesaikan tugas tertunda.'],
]
export function zodiac(day, month) {
  if (!Number.isInteger(day) || !Number.isInteger(month) || day < 1 || day > 31 || month < 1 || month > 12)
    return null
  const idx = day <= ZODIAC[month - 1][2] ? month - 1 : month
  const [nama, icon, , ramalan] = ZODIAC[idx]
  return { nama, icon, ramalan }
}
const SHIO = [
  ['Tikus', '🐀', 'cerdik dan hemat'], ['Kerbau', '🐂', 'tekun dan dapat diandalkan'],
  ['Macan', '🐅', 'berani dan bersemangat'], ['Kelinci', '🐇', 'lembut dan beruntung'],
  ['Naga', '🐉', 'kuat dan berwibawa'], ['Ular', '🐍', 'bijaksana dan tenang'],
  ['Kuda', '🐎', 'bebas dan enerjik'], ['Kambing', '🐐', 'kreatif dan penyayang'],
  ['Monyet', '🐒', 'pintar dan lincah'], ['Ayam', '🐓', 'rajin dan percaya diri'],
  ['Anjing', '🐕', 'setia dan jujur'], ['Babi', '🐖', 'tulus dan murah hati'],
]
export function shio(year) {
  if (!Number.isInteger(year) || year < 1900 || year > 2100) return null
  const [nama, icon, sifat] = SHIO[(year - 4) % 12]
  return { nama, icon, sifat }
}

// ---------- werewolf sederhana ----------
// Peran: werewolf (bunuh), peramal (cek peran), dokter (selamatkan),
// warga. Fase: lobby -> malam -> siang (vote) -> malam ... sampai
// semua werewolf tereliminasi (warga menang) atau werewolf >= warga.
export const WW_MIN = 4, WW_MAX = 12
export function createWerewolf(host, chat, now = Date.now()) {
  return { chat, host, players: [host], roles: {}, alive: [], phase: 'lobby',
    night: {}, votes: {}, day: 0, winner: null, expiresAt: now + 15 * 60 * 1000 }
}
export function wwJoin(game, player) {
  if (game.phase !== 'lobby') return { ok: false, reason: 'sudah-mulai' }
  if (game.players.includes(player)) return { ok: false, reason: 'sudah-gabung' }
  if (game.players.length >= WW_MAX) return { ok: false, reason: 'penuh' }
  game.players.push(player)
  return { ok: true }
}
export function wwStart(game, rng = Math.random) {
  if (game.phase !== 'lobby') return { ok: false, reason: 'sudah-mulai' }
  if (game.players.length < WW_MIN) return { ok: false, reason: 'kurang' }
  const order = shuffle(game.players, rng)
  const wwCount = game.players.length >= 8 ? 2 : 1
  order.forEach((p, i) => {
    game.roles[p] = i < wwCount ? 'werewolf'
      : i === wwCount ? 'peramal'
      : i === wwCount + 1 && game.players.length >= 5 ? 'dokter' : 'warga'
  })
  game.alive = [...game.players]
  game.phase = 'malam'; game.day = 1; game.night = {}; game.votes = {}
  return { ok: true, wwCount }
}
export const wwAliveByRole = (game, role) =>
  game.alive.filter(p => game.roles[p] === role)
export function wwWinner(game) {
  const ww = wwAliveByRole(game, 'werewolf').length
  const others = game.alive.length - ww
  if (ww === 0) return 'warga'
  if (ww >= others) return 'werewolf'
  return null
}
const WW_ACTIONS = { bunuh: 'werewolf', ramal: 'peramal', sembuh: 'dokter' }
export function wwNightAction(game, player, action, target) {
  if (game.phase !== 'malam') return { ok: false, reason: 'bukan-malam' }
  if (!game.alive.includes(player)) return { ok: false, reason: 'sudah-mati' }
  if (game.roles[player] !== WW_ACTIONS[action]) return { ok: false, reason: 'bukan-peranmu' }
  if (!game.alive.includes(target)) return { ok: false, reason: 'target-mati' }
  if (action === 'bunuh' && game.roles[target] === 'werewolf')
    return { ok: false, reason: 'sesama-werewolf' }
  game.night[action] = target
  return { ok: true, complete: wwNightComplete(game) }
}
export function wwNightComplete(game) {
  const need = ['bunuh']
  if (wwAliveByRole(game, 'peramal').length) need.push('ramal')
  if (wwAliveByRole(game, 'dokter').length) need.push('sembuh')
  return need.every(a => game.night[a])
}
// Selesaikan malam: korban werewolf mati kecuali diselamatkan dokter.
export function wwResolveNight(game) {
  const victim = game.night.bunuh || null
  const saved = victim && game.night.sembuh === victim
  const died = victim && !saved ? victim : null
  if (died) game.alive = game.alive.filter(p => p !== died)
  const seerTarget = game.night.ramal || null
  const seerResult = seerTarget
    ? { target: seerTarget, isWerewolf: game.roles[seerTarget] === 'werewolf' } : null
  game.night = {}; game.votes = {}
  game.winner = wwWinner(game)
  game.phase = game.winner ? 'selesai' : 'siang'
  return { died, saved: !!saved, seerResult, winner: game.winner }
}
export function wwVote(game, player, target) {
  if (game.phase !== 'siang') return { ok: false, reason: 'bukan-siang' }
  if (!game.alive.includes(player)) return { ok: false, reason: 'sudah-mati' }
  if (!game.alive.includes(target)) return { ok: false, reason: 'target-mati' }
  if (player === target) return { ok: false, reason: 'diri-sendiri' }
  game.votes[player] = target
  return { ok: true, complete: Object.keys(game.votes).length >= game.alive.length }
}
export function wwResolveVote(game) {
  const counts = {}
  for (const t of Object.values(game.votes)) counts[t] = (counts[t] || 0) + 1
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
  const tie = sorted.length > 1 && sorted[0][1] === sorted[1][1]
  const eliminated = sorted.length && !tie ? sorted[0][0] : null
  if (eliminated) game.alive = game.alive.filter(p => p !== eliminated)
  game.votes = {}; game.night = {}
  game.winner = wwWinner(game)
  if (!game.winner) { game.phase = 'malam'; game.day++ } else game.phase = 'selesai'
  return { eliminated, tie, counts, winner: game.winner,
    role: eliminated ? game.roles[eliminated] : null }
}

// ---------- penyimpanan sesi (per chat) ----------
export const sessions = {
  ttt: new Map(), angka: new Map(), kata: new Map(),
  kuis: new Map(), tekateki: new Map(), werewolf: new Map(),
}
export function getSession(map, key, now = Date.now()) {
  const s = map.get(key)
  if (!s) return null
  if (s.expiresAt && s.expiresAt < now) { map.delete(key); return null }
  return s
}
export function findWerewolfByPlayer(player, now = Date.now()) {
  for (const [chat, game] of sessions.werewolf) {
    if (game.expiresAt < now) { sessions.werewolf.delete(chat); continue }
    if (game.players.includes(player) && game.phase !== 'selesai') return game
  }
  return null
}

// Islami + utilitas lokal Rinara-MD (referensi PREM18, versi lokal).
// Semua data tertanam di file ini: TANPA API luar, TANPA dependency.
// Jadwal sholat sengaja TIDAK dihitung/dikarang di sini — butuh metode
// hisab + sumber resmi per lokasi, jadi plugin menjelaskan belum ada.
//
// Catatan akurasi: transliterasi mengikuti ejaan Indonesia yang umum;
// daftar Asmaul Husna & bacaan bisa berbeda antar riwayat/mazhab.
// Untuk ibadah, rujuk mushaf/guru setempat bila ragu.
import { config } from '../config.js'

// ---------- Asmaul Husna (99, daftar populer) ----------
// [nama, arab, arti]
const ASMAUL_RAW = [
  ['Ar-Rahman', 'الرحمن', 'Maha Pengasih'],
  ['Ar-Rahim', 'الرحيم', 'Maha Penyayang'],
  ['Al-Malik', 'الملك', 'Maha Merajai'],
  ['Al-Quddus', 'القدوس', 'Maha Suci'],
  ['As-Salam', 'السلام', 'Maha Memberi Kesejahteraan'],
  ["Al-Mu'min", 'المؤمن', 'Maha Memberi Keamanan'],
  ['Al-Muhaymin', 'المهيمن', 'Maha Memelihara dan Mengawasi'],
  ['Al-Aziz', 'العزيز', 'Maha Perkasa'],
  ['Al-Jabbar', 'الجبار', 'Maha Berkehendak Mutlak'],
  ['Al-Mutakabbir', 'المتكبر', 'Maha Memiliki Kebesaran'],
  ['Al-Khaliq', 'الخالق', 'Maha Pencipta'],
  ["Al-Bari'", 'البارئ', 'Maha Mengadakan dari Tiada'],
  ['Al-Mushawwir', 'المصور', 'Maha Membentuk Rupa'],
  ['Al-Ghaffar', 'الغفار', 'Maha Pengampun'],
  ['Al-Qahhar', 'القهار', 'Maha Menaklukkan'],
  ['Al-Wahhab', 'الوهاب', 'Maha Pemberi Karunia'],
  ['Ar-Razzaq', 'الرزاق', 'Maha Pemberi Rezeki'],
  ['Al-Fattah', 'الفتاح', 'Maha Pembuka Rahmat'],
  ["Al-'Alim", 'العليم', 'Maha Mengetahui'],
  ['Al-Qabidh', 'القابض', 'Maha Menyempitkan'],
  ['Al-Basith', 'الباسط', 'Maha Melapangkan'],
  ['Al-Khafidh', 'الخافض', 'Maha Merendahkan'],
  ["Ar-Rafi'", 'الرافع', 'Maha Meninggikan'],
  ["Al-Mu'izz", 'المعز', 'Maha Memuliakan'],
  ['Al-Mudzill', 'المذل', 'Maha Menghinakan'],
  ["As-Sami'", 'السميع', 'Maha Mendengar'],
  ['Al-Bashir', 'البصير', 'Maha Melihat'],
  ['Al-Hakam', 'الحكم', 'Maha Menetapkan Hukum'],
  ["Al-'Adl", 'العدل', 'Maha Adil'],
  ['Al-Lathif', 'اللطيف', 'Maha Lembut'],
  ['Al-Khabir', 'الخبير', 'Maha Mengetahui dengan Teliti'],
  ['Al-Halim', 'الحليم', 'Maha Penyantun'],
  ["Al-'Azhim", 'العظيم', 'Maha Agung'],
  ['Al-Ghafur', 'الغفور', 'Maha Pengampun'],
  ['Asy-Syakur', 'الشكور', 'Maha Menghargai dan Membalas Kebaikan'],
  ["Al-'Aliyy", 'العلي', 'Maha Tinggi'],
  ['Al-Kabir', 'الكبير', 'Maha Besar'],
  ['Al-Hafizh', 'الحفيظ', 'Maha Memelihara'],
  ['Al-Muqit', 'المقيت', 'Maha Pemberi Kecukupan'],
  ['Al-Hasib', 'الحسيب', 'Maha Membuat Perhitungan'],
  ['Al-Jalil', 'الجليل', 'Maha Luhur'],
  ['Al-Karim', 'الكريم', 'Maha Mulia dan Pemurah'],
  ['Ar-Raqib', 'الرقيب', 'Maha Mengawasi'],
  ['Al-Mujib', 'المجيب', 'Maha Mengabulkan'],
  ["Al-Wasi'", 'الواسع', 'Maha Luas'],
  ['Al-Hakim', 'الحكيم', 'Maha Bijaksana'],
  ['Al-Wadud', 'الودود', 'Maha Mencintai'],
  ['Al-Majid', 'المجيد', 'Maha Mulia'],
  ["Al-Ba'its", 'الباعث', 'Maha Membangkitkan'],
  ['Asy-Syahid', 'الشهيد', 'Maha Menyaksikan'],
  ['Al-Haqq', 'الحق', 'Maha Benar'],
  ['Al-Wakil', 'الوكيل', 'Maha Memelihara Urusan Makhluk'],
  ['Al-Qawiyy', 'القوي', 'Maha Kuat'],
  ['Al-Matin', 'المتين', 'Maha Kokoh'],
  ['Al-Waliyy', 'الولي', 'Maha Melindungi'],
  ['Al-Hamid', 'الحميد', 'Maha Terpuji'],
  ['Al-Muhshi', 'المحصي', 'Maha Menghitung'],
  ["Al-Mubdi'", 'المبدئ', 'Maha Memulai'],
  ["Al-Mu'id", 'المعيد', 'Maha Mengembalikan'],
  ['Al-Muhyi', 'المحيي', 'Maha Menghidupkan'],
  ['Al-Mumit', 'المميت', 'Maha Mematikan'],
  ['Al-Hayy', 'الحي', 'Maha Hidup'],
  ['Al-Qayyum', 'القيوم', 'Maha Berdiri Sendiri dan Mengurus Makhluk'],
  ['Al-Wajid', 'الواجد', 'Maha Menemukan'],
  ['Al-Majid (Al-Maajid)', 'الماجد', 'Maha Mulia'],
  ['Al-Wahid', 'الواحد', 'Maha Esa'],
  ['Al-Ahad', 'الأحد', 'Maha Esa'],
  ['Ash-Shamad', 'الصمد', 'Tempat Bergantung Semua Makhluk'],
  ['Al-Qadir', 'القادر', 'Maha Kuasa'],
  ['Al-Muqtadir', 'المقتدر', 'Maha Berkuasa Sempurna'],
  ['Al-Muqaddim', 'المقدم', 'Maha Mendahulukan'],
  ["Al-Mu'akhkhir", 'المؤخر', 'Maha Mengakhirkan'],
  ['Al-Awwal', 'الأول', 'Maha Awal'],
  ['Al-Akhir', 'الآخر', 'Maha Akhir'],
  ['Azh-Zhahir', 'الظاهر', 'Maha Nyata'],
  ['Al-Bathin', 'الباطن', 'Maha Tersembunyi'],
  ['Al-Wali', 'الوالي', 'Maha Menguasai dan Memerintah'],
  ["Al-Muta'ali", 'المتعالي', 'Maha Tinggi'],
  ['Al-Barr', 'البر', 'Maha Baik dan Dermawan'],
  ['At-Tawwab', 'التواب', 'Maha Penerima Tobat'],
  ['Al-Muntaqim', 'المنتقم', 'Maha Pemberi Balasan'],
  ["Al-'Afuww", 'العفو', 'Maha Pemaaf'],
  ["Ar-Ra'uf", 'الرؤوف', 'Maha Pengasih dan Penyantun'],
  ['Malikul Mulk', 'مالك الملك', 'Maha Pemilik Kerajaan'],
  ['Dzul Jalali wal Ikram', 'ذو الجلال والإكرام', 'Maha Pemilik Kebesaran dan Kemuliaan'],
  ['Al-Muqsith', 'المقسط', 'Maha Pemberi Keadilan'],
  ["Al-Jami'", 'الجامع', 'Maha Mengumpulkan'],
  ['Al-Ghaniyy', 'الغني', 'Maha Kaya'],
  ['Al-Mughni', 'المغني', 'Maha Memberi Kekayaan dan Kecukupan'],
  ["Al-Mani'", 'المانع', 'Maha Mencegah'],
  ['Adh-Dharr', 'الضار', 'Maha Menimpakan Kemudaratan'],
  ["An-Nafi'", 'النافع', 'Maha Memberi Manfaat'],
  ['An-Nur', 'النور', 'Maha Bercahaya'],
  ['Al-Hadi', 'الهادي', 'Maha Memberi Petunjuk'],
  ["Al-Badi'", 'البديع', 'Maha Pencipta Tanpa Contoh Sebelumnya'],
  ['Al-Baqi', 'الباقي', 'Maha Kekal'],
  ['Al-Warits', 'الوارث', 'Maha Pewaris'],
  ['Ar-Rasyid', 'الرشيد', 'Maha Memberi Petunjuk ke Jalan yang Lurus'],
  ['Ash-Shabur', 'الصبور', 'Maha Sabar'],
]
export const ASMAUL_HUSNA = ASMAUL_RAW.map(([nama, arab, arti], i) =>
  ({ no: i + 1, nama, arab, arti }))

const norm = (s) => String(s || '').toLowerCase()
  .replace(/['’`]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()

export function searchAsmaul(query) {
  const q = norm(query)
  if (!q) return []
  if (/^\d+$/.test(q)) {
    const hit = ASMAUL_HUSNA[Number(q) - 1]
    return hit ? [hit] : []
  }
  const compact = q.replace(/ /g, '')
  return ASMAUL_HUSNA.filter(a =>
    norm(a.nama).includes(q) || norm(a.nama).replace(/ /g, '').includes(compact) ||
    norm(a.arti).includes(q))
}

export function randomAsmaul(rng = Math.random) {
  const i = Math.min(ASMAUL_HUSNA.length - 1, Math.max(0, Math.floor(rng() * ASMAUL_HUSNA.length)))
  return ASMAUL_HUSNA[i]
}

// ---------- Dzikir counter sesi (in-memory, hilang saat restart) ----------
export const DZIKIR_PRESET = {
  subhanallah: 'Subhanallah (سُبْحَانَ الله)',
  alhamdulillah: 'Alhamdulillah (الْحَمْدُ لِلَّه)',
  allahuakbar: 'Allahu Akbar (اللهُ أَكْبَر)',
  astaghfirullah: 'Astaghfirullah (أَسْتَغْفِرُ الله)',
  lailahaillallah: 'La ilaha illallah (لَا إِلَهَ إِلَّا الله)',
  shalawat: 'Allahumma shalli ala Muhammad (اللَّهُمَّ صَلِّ عَلَى مُحَمَّد)',
}
export const DZIKIR_MAX_TARGET = 10000

// Factory biar test bisa pakai store sendiri tanpa nyampur sesi asli.
export function createDzikirStore() {
  const sessions = new Map()
  return {
    get: (key) => sessions.get(key) || null,
    start(key, lafaz, target = 33) {
      const t = Math.floor(Number(target))
      if (!lafaz || !Number.isFinite(t) || t < 1 || t > DZIKIR_MAX_TARGET) return null
      const s = { lafaz: String(lafaz).slice(0, 80), count: 0, target: t, startedAt: Date.now() }
      if (sessions.size >= 1000 && !sessions.has(key)) sessions.delete(sessions.keys().next().value)
      sessions.set(key, s)
      return s
    },
    add(key, n = 1) {
      const s = sessions.get(key)
      const inc = Math.floor(Number(n))
      if (!s || !Number.isFinite(inc) || inc < 1 || inc > 1000) return null
      s.count = Math.min(s.count + inc, DZIKIR_MAX_TARGET)
      return s
    },
    reset: (key) => sessions.delete(key),
    get size() { return sessions.size },
  }
}
export const dzikirStore = createDzikirStore()

// ---------- Doa harian lokal ----------
export const DOA = [
  { key: 'bangun', judul: 'Bangun Tidur', latin: 'Alhamdulillahilladzi ahyana ba\'da ma amatana wa ilaihin-nusyur.', arti: 'Segala puji bagi Allah yang menghidupkan kami setelah mematikan kami, dan kepada-Nya kami dibangkitkan.' },
  { key: 'tidur', judul: 'Sebelum Tidur', latin: 'Bismika Allahumma ahya wa bismika amut.', arti: 'Dengan nama-Mu ya Allah aku hidup, dan dengan nama-Mu aku mati.' },
  { key: 'makan', judul: 'Sebelum Makan', latin: 'Bismillah. Allahumma barik lana fima razaqtana wa qina \'adzaban-nar.', arti: 'Dengan nama Allah. Ya Allah, berkahilah rezeki yang Engkau berikan kepada kami dan jagalah kami dari siksa neraka.' },
  { key: 'sesudahmakan', judul: 'Sesudah Makan', latin: 'Alhamdulillahilladzi ath\'amana wa saqana wa ja\'alana minal-muslimin.', arti: 'Segala puji bagi Allah yang memberi kami makan dan minum serta menjadikan kami termasuk orang-orang muslim.' },
  { key: 'masukwc', judul: 'Masuk Kamar Mandi/WC', latin: 'Allahumma inni a\'udzu bika minal-khubutsi wal-khaba\'its.', arti: 'Ya Allah, aku berlindung kepada-Mu dari setan laki-laki dan setan perempuan.' },
  { key: 'keluarwc', judul: 'Keluar Kamar Mandi/WC', latin: 'Ghufranaka.', arti: 'Aku memohon ampunan-Mu (ya Allah).' },
  { key: 'masukmasjid', judul: 'Masuk Masjid', latin: 'Allahummaftah li abwaba rahmatik.', arti: 'Ya Allah, bukakanlah untukku pintu-pintu rahmat-Mu.' },
  { key: 'keluarmasjid', judul: 'Keluar Masjid', latin: 'Allahumma inni as\'aluka min fadhlika.', arti: 'Ya Allah, sesungguhnya aku memohon karunia-Mu.' },
  { key: 'perjalanan', judul: 'Naik Kendaraan/Perjalanan', latin: 'Subhanalladzi sakhkhara lana hadza wa ma kunna lahu muqrinin, wa inna ila rabbina lamunqalibun.', arti: 'Mahasuci Allah yang menundukkan kendaraan ini untuk kami, padahal kami tidak mampu menguasainya, dan sesungguhnya kami akan kembali kepada Tuhan kami.' },
  { key: 'belajar', judul: 'Belajar/Menuntut Ilmu', latin: 'Rabbi zidni \'ilma, warzuqni fahma.', arti: 'Ya Tuhanku, tambahkanlah ilmu kepadaku dan berilah aku rezeki berupa pemahaman.' },
  { key: 'orangtua', judul: 'Untuk Kedua Orang Tua', latin: 'Rabbighfir li wa liwalidayya warhamhuma kama rabbayani shaghira.', arti: 'Ya Tuhanku, ampunilah aku dan kedua orang tuaku, dan sayangilah mereka sebagaimana mereka menyayangiku di waktu kecil.' },
  { key: 'hujan', judul: 'Ketika Hujan Turun', latin: 'Allahumma shayyiban nafi\'an.', arti: 'Ya Allah, jadikanlah hujan ini hujan yang bermanfaat.' },
  { key: 'keluarrumah', judul: 'Keluar Rumah', latin: 'Bismillahi tawakkaltu \'alallah, la haula wa la quwwata illa billah.', arti: 'Dengan nama Allah, aku bertawakal kepada Allah; tidak ada daya dan kekuatan kecuali dengan pertolongan Allah.' },
  { key: 'masukrumah', judul: 'Masuk Rumah', latin: 'Bismillahi walajna, wa bismillahi kharajna, wa \'ala rabbina tawakkalna.', arti: 'Dengan nama Allah kami masuk, dengan nama Allah kami keluar, dan kepada Tuhan kami, kami bertawakal.' },
]

export function findDoa(query, rng = Math.random) {
  const q = norm(query).replace(/ /g, '')
  if (!q) return null
  if (q === 'acak' || q === 'random') return DOA[Math.min(DOA.length - 1, Math.floor(rng() * DOA.length))]
  return DOA.find(d => d.key === q) ||
    DOA.find(d => norm(d.judul).replace(/ /g, '').includes(q)) || null
}

// ---------- Ayat Kursi (QS Al-Baqarah: 255) ----------
export const AYAT_KURSI = {
  arab: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
  latin: 'Allahu la ilaha illa huwal-hayyul-qayyum. La ta\'khudzuhu sinatuw wa la naum. Lahu ma fis-samawati wa ma fil-ardh. Man dzalladzi yasyfa\'u \'indahu illa bi-idznih. Ya\'lamu ma baina aidihim wa ma khalfahum, wa la yuhithuna bisyai\'im min \'ilmihi illa bima sya\'. Wasi\'a kursiyyuhus-samawati wal-ardh, wa la ya\'uduhu hifzhuhuma, wa huwal-\'aliyyul-\'azhim.',
  arti: 'Allah, tidak ada tuhan selain Dia, Yang Mahahidup lagi terus-menerus mengurus makhluk-Nya. Dia tidak mengantuk dan tidak tidur. Milik-Nya apa yang ada di langit dan di bumi. Tidak ada yang dapat memberi syafaat di sisi-Nya tanpa izin-Nya. Dia mengetahui apa yang ada di hadapan mereka dan di belakang mereka, dan mereka tidak mengetahui sesuatu pun dari ilmu-Nya kecuali apa yang Dia kehendaki. Kursi-Nya meliputi langit dan bumi. Dia tidak merasa berat memelihara keduanya. Dia Mahatinggi lagi Mahaagung.',
}

// ---------- Niat sholat ----------
export const NIAT = {
  subuh: { judul: 'Niat Sholat Subuh', latin: 'Ushalli fardhash-shubhi rak\'ataini mustaqbilal-qiblati ada\'an lillahi ta\'ala.', arti: 'Aku berniat sholat fardhu Subuh dua rakaat menghadap kiblat, tunai, karena Allah Ta\'ala.' },
  dzuhur: { judul: 'Niat Sholat Dzuhur', latin: 'Ushalli fardhazh-zhuhri arba\'a raka\'atin mustaqbilal-qiblati ada\'an lillahi ta\'ala.', arti: 'Aku berniat sholat fardhu Dzuhur empat rakaat menghadap kiblat, tunai, karena Allah Ta\'ala.' },
  ashar: { judul: 'Niat Sholat Ashar', latin: 'Ushalli fardhal-\'ashri arba\'a raka\'atin mustaqbilal-qiblati ada\'an lillahi ta\'ala.', arti: 'Aku berniat sholat fardhu Ashar empat rakaat menghadap kiblat, tunai, karena Allah Ta\'ala.' },
  maghrib: { judul: 'Niat Sholat Maghrib', latin: 'Ushalli fardhal-maghribi tsalatsa raka\'atin mustaqbilal-qiblati ada\'an lillahi ta\'ala.', arti: 'Aku berniat sholat fardhu Maghrib tiga rakaat menghadap kiblat, tunai, karena Allah Ta\'ala.' },
  isya: { judul: 'Niat Sholat Isya', latin: 'Ushalli fardhal-\'isya\'i arba\'a raka\'atin mustaqbilal-qiblati ada\'an lillahi ta\'ala.', arti: 'Aku berniat sholat fardhu Isya empat rakaat menghadap kiblat, tunai, karena Allah Ta\'ala.' },
  jumat: { judul: 'Niat Sholat Jumat', latin: 'Ushalli fardhal-jumu\'ati rak\'ataini mustaqbilal-qiblati ada\'an lillahi ta\'ala.', arti: 'Aku berniat sholat fardhu Jumat dua rakaat menghadap kiblat, tunai, karena Allah Ta\'ala.' },
  witir: { judul: 'Niat Sholat Witir', latin: 'Ushalli sunnatal-witri rak\'ataini mustaqbilal-qiblati ada\'an lillahi ta\'ala. (sesuaikan jumlah rakaat)', arti: 'Aku berniat sholat sunnah Witir dua rakaat menghadap kiblat, tunai, karena Allah Ta\'ala.' },
  tahajud: { judul: 'Niat Sholat Tahajud', latin: 'Ushalli sunnatat-tahajjudi rak\'ataini mustaqbilal-qiblati ada\'an lillahi ta\'ala.', arti: 'Aku berniat sholat sunnah Tahajud dua rakaat menghadap kiblat, tunai, karena Allah Ta\'ala.' },
  dhuha: { judul: 'Niat Sholat Dhuha', latin: 'Ushalli sunnatadh-dhuha rak\'ataini mustaqbilal-qiblati ada\'an lillahi ta\'ala.', arti: 'Aku berniat sholat sunnah Dhuha dua rakaat menghadap kiblat, tunai, karena Allah Ta\'ala.' },
  tarawih: { judul: 'Niat Sholat Tarawih', latin: 'Ushalli sunnatat-tarawihi rak\'ataini mustaqbilal-qiblati ada\'an lillahi ta\'ala.', arti: 'Aku berniat sholat sunnah Tarawih dua rakaat menghadap kiblat, tunai, karena Allah Ta\'ala.' },
}

// ---------- Bacaan sholat ringkas ----------
export const BACAAN = {
  takbir: { judul: 'Takbiratul Ihram', latin: 'Allahu akbar.', arti: 'Allah Mahabesar.' },
  iftitah: { judul: 'Doa Iftitah (salah satu riwayat)', latin: 'Allahu akbaru kabira, walhamdu lillahi katsira, wa subhanallahi bukrataw wa ashila. Inni wajjahtu wajhiya lilladzi fatharas-samawati wal-ardha hanifam muslima, wa ma ana minal-musyrikin. Inna shalati wa nusuki wa mahyaya wa mamati lillahi rabbil-\'alamin. La syarika lahu, wa bidzalika umirtu wa ana minal-muslimin.', arti: 'Allah Mahabesar lagi Mahasempurna, segala puji bagi Allah sebanyak-banyaknya, Mahasuci Allah pagi dan petang. Sesungguhnya aku menghadapkan wajahku kepada Allah yang menciptakan langit dan bumi dengan lurus dan berserah diri, dan aku bukan termasuk orang musyrik. Sesungguhnya sholatku, ibadahku, hidupku, dan matiku hanya untuk Allah Tuhan semesta alam. Tiada sekutu bagi-Nya, dan dengan itulah aku diperintahkan, dan aku termasuk orang muslim.' },
  fatihah: { judul: 'Al-Fatihah', latin: 'Bismillahir-rahmanir-rahim. Alhamdu lillahi rabbil-\'alamin. Ar-rahmanir-rahim. Maliki yaumid-din. Iyyaka na\'budu wa iyyaka nasta\'in. Ihdinash-shirathal-mustaqim. Shirathalladzina an\'amta \'alaihim, ghairil-maghdhubi \'alaihim wa ladh-dhallin. Amin.', arti: 'Dengan nama Allah Yang Maha Pengasih lagi Maha Penyayang. Segala puji bagi Allah Tuhan semesta alam. Yang Maha Pengasih lagi Maha Penyayang. Pemilik hari pembalasan. Hanya kepada-Mu kami menyembah dan hanya kepada-Mu kami memohon pertolongan. Tunjukilah kami jalan yang lurus, yaitu jalan orang-orang yang Engkau beri nikmat, bukan jalan mereka yang dimurkai dan bukan pula jalan orang yang sesat. Amin.' },
  ruku: { judul: 'Ruku', latin: 'Subhana rabbiyal-\'azhimi wa bihamdih. (dibaca 3x)', arti: 'Mahasuci Tuhanku Yang Mahaagung dan dengan memuji-Nya.' },
  iktidal: { judul: "I'tidal", latin: 'Sami\'allahu liman hamidah. Rabbana lakal-hamdu mil\'us-samawati wa mil\'ul-ardhi wa mil\'u ma syi\'ta min syai\'in ba\'du.', arti: 'Allah mendengar orang yang memuji-Nya. Ya Tuhan kami, bagi-Mu segala puji sepenuh langit, sepenuh bumi, dan sepenuh apa pun yang Engkau kehendaki sesudah itu.' },
  sujud: { judul: 'Sujud', latin: 'Subhana rabbiyal-a\'la wa bihamdih. (dibaca 3x)', arti: 'Mahasuci Tuhanku Yang Mahatinggi dan dengan memuji-Nya.' },
  duduk: { judul: 'Duduk di Antara Dua Sujud', latin: 'Rabbighfir li, warhamni, wajburni, warfa\'ni, warzuqni, wahdini, wa \'afini, wa\'fu \'anni.', arti: 'Ya Tuhanku, ampunilah aku, sayangilah aku, cukupkanlah kekuranganku, angkatlah derajatku, berilah aku rezeki, berilah aku petunjuk, sehatkanlah aku, dan maafkanlah aku.' },
  tasyahud: { judul: 'Tasyahud', latin: 'At-tahiyyatu lillahi wash-shalawatu wath-thayyibat. Assalamu \'alaika ayyuhan-nabiyyu wa rahmatullahi wa barakatuh. Assalamu \'alaina wa \'ala \'ibadillahish-shalihin. Asyhadu an la ilaha illallah, wa asyhadu anna Muhammadan \'abduhu wa rasuluh.', arti: 'Segala penghormatan, sholawat, dan kebaikan hanya untuk Allah. Salam sejahtera atasmu wahai Nabi, beserta rahmat dan berkah Allah. Salam sejahtera atas kami dan hamba-hamba Allah yang saleh. Aku bersaksi tiada tuhan selain Allah, dan aku bersaksi Muhammad adalah hamba dan utusan-Nya.' },
  shalawat: { judul: 'Shalawat (tasyahud akhir)', latin: 'Allahumma shalli \'ala Muhammad wa \'ala ali Muhammad, kama shallaita \'ala Ibrahim wa \'ala ali Ibrahim, innaka hamidum majid. Allahumma barik \'ala Muhammad wa \'ala ali Muhammad, kama barakta \'ala Ibrahim wa \'ala ali Ibrahim, innaka hamidum majid.', arti: 'Ya Allah, limpahkan sholawat kepada Muhammad dan keluarga Muhammad, sebagaimana Engkau melimpahkan sholawat kepada Ibrahim dan keluarga Ibrahim. Sesungguhnya Engkau Maha Terpuji lagi Maha Mulia. Ya Allah, limpahkan berkah kepada Muhammad dan keluarga Muhammad, sebagaimana Engkau melimpahkan berkah kepada Ibrahim dan keluarga Ibrahim. Sesungguhnya Engkau Maha Terpuji lagi Maha Mulia.' },
  salam: { judul: 'Salam', latin: 'Assalamu \'alaikum wa rahmatullah.', arti: 'Semoga keselamatan dan rahmat Allah tercurah atas kalian.' },
}

// ---------- Kalender & waktu (Intl, lokal) ----------
export function formatTanggalWIB(date = new Date()) {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(date)
}

export function formatJam(date = new Date(), timeZone = 'Asia/Jakarta') {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone,
  }).format(date).replace(/\./g, ':')
}

// Hijriah via kalender islamic bawaan Intl (tanpa API luar).
// Hasil bisa berbeda 1 hari dari penetapan resmi hilal pemerintah.
export function hijriah(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('id-ID-u-ca-islamic', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta',
  })
  const parts = Object.fromEntries(fmt.formatToParts(date).map(p => [p.type, p.value]))
  return {
    day: Number(parts.day), month: parts.month, year: Number(parts.year),
    text: `${parts.day} ${parts.month} ${parts.year} H`,
  }
}

// Parse tanggal opsional YYYY-MM-DD (tengah hari WIB biar tidak geser).
export function parseTanggalInput(text) {
  const m = String(text || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) return null
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00+07:00`)
  if (Number.isNaN(d.getTime())) return null
  // Tolak tanggal mustahil yang "digeser" JS, mis. 2026-02-31.
  const back = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(d)
  return back === `${m[1]}-${m[2]}-${m[3]}` ? d : null
}

// ---------- Arah kiblat (great-circle dari koordinat input) ----------
export const KAABA = { lat: 21.4225, lon: 39.8262 }
const rad = (deg) => deg * Math.PI / 180
const ARAH = ['Utara', 'Utara-Timur Laut', 'Timur Laut', 'Timur-Timur Laut', 'Timur',
  'Timur-Tenggara', 'Tenggara', 'Selatan-Tenggara', 'Selatan', 'Selatan-Barat Daya',
  'Barat Daya', 'Barat-Barat Daya', 'Barat', 'Barat-Barat Laut', 'Barat Laut', 'Utara-Barat Laut']

export function parseKoordinat(text) {
  const raw = String(text || '').trim()
  if (!raw) return null
  let parts
  if (/^-?\d+\.\d+\s*,\s*-?\d+\.\d+$/.test(raw)) parts = raw.split(',') // -6.2, 106.8
  else parts = raw.split(/[\s;]+/).filter(Boolean) // "-6,2 106,8" / "-6.2 106.8"
  if (parts.length !== 2) return null
  const [lat, lon] = parts.map(p => Number(p.replace(',', '.')))
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null
  return { lat, lon }
}

export function qibla(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) ||
      lat < -90 || lat > 90 || lon < -180 || lon > 180) return null
  const phi1 = rad(lat), phi2 = rad(KAABA.lat), dLambda = rad(KAABA.lon - lon)
  const y = Math.sin(dLambda)
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(dLambda)
  const bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360
  const dPhi = rad(KAABA.lat - lat)
  const a = Math.sin(dPhi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2
  const distanceKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return {
    bearing, distanceKm,
    arah: ARAH[Math.round(bearing / 22.5) % 16],
    // Tepat di Ka'bah arah mata angin tidak terdefinisi.
    diKaaba: distanceKm < 0.1,
  }
}

// ---------- Utilitas bot ----------
export function formatDuration(seconds) {
  let s = Math.max(0, Math.floor(Number(seconds) || 0))
  const d = Math.floor(s / 86400); s %= 86400
  const h = Math.floor(s / 3600); s %= 3600
  const m = Math.floor(s / 60); s %= 60
  const parts = []
  if (d) parts.push(`${d} hari`)
  if (h) parts.push(`${h} jam`)
  if (m) parts.push(`${m} menit`)
  parts.push(`${s} detik`)
  return parts.join(' ')
}

export function runtimeInfo(now = Date.now()) {
  const mem = process.memoryUsage()
  return {
    uptime: formatDuration(process.uptime()),
    node: process.version,
    platform: `${process.platform} ${process.arch}`,
    rssMB: Math.round(mem.rss / 1048576),
    heapMB: Math.round(mem.heapUsed / 1048576),
    now,
  }
}

// Owner/kontak dari config; nomor placeholder (628xxx) tidak ditampilkan.
export function ownerContacts(cfg = config) {
  const numbers = (cfg.owners || [])
    .map(n => String(n).replace(/\D/g, ''))
    .filter(n => n.length >= 10 && !/x/i.test(n) && !/^(\d)\1+$/.test(n))
  return { name: cfg.ownerName || 'Owner', bot: cfg.namebot || 'Rinara-MD', web: cfg.web || '', numbers }
}

// ---------- Rules & FAQ AKSPEN (lokal, ringkas) ----------
export const RULES_AKSPEN = [
  'Sopan ke sesama member dan admin; beda pendapat boleh, menyerang pribadi tidak.',
  'Dilarang spam, promosi tanpa izin, dan menyebar link berbahaya.',
  'Karya yang diterbitkan harus karya sendiri; plagiarisme akan ditindak admin.',
  'Novel di AKSPEN gratis dibaca member; tidak ada koin/pembayaran di bot ini.',
  'Jangan membagikan kata sandi, kode OTP, atau data pribadi siapa pun.',
  'Konten melanggar hukum, SARA, dan pornografi dilarang.',
  'Keputusan admin soal moderasi bersifat final; sampaikan keberatan dengan sopan lewat kontak owner.',
]

export const FAQ_AKSPEN = [
  { key: 'daftar', tanya: 'Bagaimana cara daftar AKSPEN?', jawab: 'Ketik `.daftar` di bot ini, atau daftar lewat web AKSPEN. Setelah daftar, kamu bisa baca bab novel dan komentar.' },
  { key: 'materi', tanya: 'Materi belajar apa saja yang ada?', jawab: 'Materi bahasa dan kepenulisan/sastra. Ketik `.materi` untuk daftarnya, `.baca` untuk membaca.' },
  { key: 'novel', tanya: 'Apakah novelnya berbayar?', jawab: 'Tidak. Novel member di AKSPEN gratis dibaca member yang sudah login; tidak ada koin.' },
  { key: 'nulis', tanya: 'Bisa menerbitkan novel sendiri?', jawab: 'Bisa, lewat Studio Sastra di web AKSPEN setelah login. Terbitkan karya sendiri, bukan karya orang lain.' },
  { key: 'tools', tanya: 'Tools apa saja yang tersedia?', jawab: 'Ketik `.tools` untuk daftar tools bahasa/kepenulisan yang jalan di WhatsApp.' },
  { key: 'limit', tanya: 'Kenapa command saya dibatasi?', jawab: 'Ada limit harian untuk pemakaian gratis. Ketik `.limit` untuk melihat sisa limitmu.' },
  { key: 'lupa', tanya: 'Lupa kata sandi, bagaimana?', jawab: 'Gunakan fitur lupa kata sandi di halaman masuk web AKSPEN, atau hubungi owner lewat `.kontak`.' },
  { key: 'lapor', tanya: 'Bagaimana melaporkan plagiarisme/pelanggaran?', jawab: 'Hubungi owner/admin lewat `.kontak` dengan bukti tautan karya dan karya aslinya.' },
]

export function findFaq(query) {
  const q = norm(query)
  if (!q) return FAQ_AKSPEN
  return FAQ_AKSPEN.filter(f => f.key.includes(q) || norm(f.tanya).includes(q) || norm(f.jawab).includes(q))
}

// Command ringkas Rinara-MD. Prefix tetap titik; command panjang
// lama tetap jalan, menu hanya menampilkan yang pendek ini.
export const TOOL_ALIASES = {
  ai:'tanya-ai', kbbi:'kbbi', tsr:'tesaurus', kb:'kamus-bahasa', tr:'translate',
  ks:'kosakata-sastra', ist:'kamus-istilah', eja:'cek-ejaan', ht:'hitung-kata',
  an:'analisis-bab', dg:'analisis-dialog', nr:'analisis-narasi', rw:'riwayat-analisis',
  nama:'nama-tokoh', lat:'prompt-latihan', mirip:'cek-kemiripan', kons:'konsistensi-tokoh',
  plot:'plot-hole', sdt:'show-dont-tell', pov:'cek-pov', judul:'judul-blurb', ol:'outline-beat',
  tb:'tata-bahasa', spok:'struktur-kalimat', idiom:'idiom-peribahasa-majas', puisi:'puisi',
  ipa:'fonetik-ipa', kj:'konjugasi', cefr:'tes-cefr', kor:'koreksi-kalimat', fc:'flashcard-srs',
  etim:'etimologi-keluarga-kata', ck:'contoh-kalimat', kol:'kolokasi-frekuensi',
  konk:'konkordansi-klasik', perpus:'perpustakaan-klasik', gaya:'gaya-penulis-klasik',
  kutip:'bank-kutipan', pace:'pacing-cliffhanger', suara:'suara-tokoh-dialog',
  sinop:'sinopsis-pitch-query', riset:'riset-sitasi-pustaka', kbf:'kosakata-bacaan-flashcard',
  kuis:'kuis-pemahaman-teks', ff:'false-friends-phrasal-irregular',
  aks:'alfabet-aksara-transliterasi', lini:'linimasa-sastra', cr:'close-reading-klasik',
}
export const ALIASES = {
  m:'menu', i:'info', d:'daftar', hub:'tautkan', ak:'akunku', pt:'putuskan',
  mt:'materi', bc:'baca', lj:'lanjut', ts:'tes', pg:'progres', nv:'novel',
  tl:'tools', to:'tool', km:'kamus', is:'istilah', kl:'kolokasi', dr:'daerah',
  lm:'limit', pr:'premium',
  ig:'infogrup', la:'listadmin', tc:'totalchat', lg:'linkgrup', ta:'tagall',
  htg:'hidetag', tad:'tagadmin', pol:'polling', wl:'welcome', gb:'goodbye',
  al:'antilink', as:'antispam', aa:'autoacc', sw:'setwelcome', sb:'setbye',
  op:'open', cl:'close', li:'lockinfo', ui:'unlockinfo', ot:'opentime', ct:'closetime',
  sn:'setname', sd:'setdesc', sp:'setpp', dp:'delpp', rl:'resetlink',
  mu:'mute', sdr:'sider', vt:'vote', uv:'upvote', dv:'downvote', cv:'checkvote',
  atx:'antitoxic', abw:'addbadword', dbw:'delbadword', lbw:'listbadword',
  algc:'antilinkgc', alwa:'antilinkwa', altt:'antilinktt', alig:'antilinkig',
  alyt:'antilinkyt', alfb:'antilinkfb', altg:'antilinktg',
  eph:'ephemeral', bio:'getbio', inv:'invite',
  p:'ping', sf:'self', pub:'public', rs:'restart', ap:'addprem', dpr:'delprem', lpr:'listprem',
}
const DISPLAY = { 'analisis-bab':'analisis','analisis-dialog':'dialog','analisis-narasi':'narasi','hitung-kata':'hitung','kamus-istilah':'istilah','idiom-peribahasa-majas':'idiom','kolokasi-frekuensi':'kolokasi','alfabet-aksara-transliterasi':'aksara','fonetik-ipa':'ipa' }
export const shortForTool = slug => DISPLAY[slug] || Object.keys(TOOL_ALIASES).find(k=>TOOL_ALIASES[k]===slug) || slug
export function resolveAlias(command, text='') {
  if (TOOL_ALIASES[command]) return { command:'tool', text:`${TOOL_ALIASES[command]}${text?' '+text:''}` }
  return { command: ALIASES[command] || command, text }
}

// Rinara-MD — konfigurasi bot WhatsApp AKSPEN RUSA.
// Nomor bisa juga diisi lewat env: BOT_NUMBER, OWNER_NUMBERS (pisah koma).
// Secret (key AI, token panel) HANYA lewat env, jangan tulis di file ini.
const envOwners = (process.env.OWNER_NUMBERS || '').split(',').map(s => s.replace(/\D/g, '')).filter(Boolean)

export const config = {
  namebot: 'Rinara-MD',
  ownerName: 'Rizieq',
  // Nomor bot yang di-pairing, format 62 tanpa + / spasi.
  pairingNumber: (process.env.BOT_NUMBER || '628xxxxxxxxxx').replace(/[^\d]/g, ''),
  usePairingCode: process.env.USE_PAIRING_CODE !== 'false', // false = QR
  pairingCode: '', // kosong = kode acak, jangan pakai kode gampang ditebak
  // Owner/admin yang boleh perintah. Tambah baris atau isi env OWNER_NUMBERS.
  owners: envOwners.length ? envOwners : ['628xxxxxxxxxx'],
  prefix: process.env.BOT_PREFIX || '.',
  // Mode awal: true = self/admin-only (cuma owner direspon). Owner bisa
  // ganti dari chat: .self / .public. Argumen --public juga membuka.
  selfMode: !process.argv.includes('--public'),
  web: (process.env.AKSPEN_API_URL || 'https://akspenrusa.my.id').replace(/\/$/, ''),
}

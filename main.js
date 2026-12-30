// Koneksi WhatsApp Rinara-MD (Baileys multi-device).
// Pairing code / QR, sesi di sessions/ (jangan share folder itu).
import makeWASocket, {
  useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, Browsers,
} from 'baileys'
import pino from 'pino'
import qrcode from 'qrcode-terminal'
import { config } from './config.js'
import { loadPlugins, handleMessage, state } from './handler.js'

await loadPlugins()

async function connect() {
  const { state: auth, saveCreds } = await useMultiFileAuthState('sessions')
  const { version } = await fetchLatestBaileysVersion().catch(() => ({ version: undefined }))
  const conn = makeWASocket({
    version,
    auth,
    logger: pino({ level: 'silent' }),
    browser: Browsers.ubuntu('Chrome'),
    printQRInTerminal: false,
  })

  if (!conn.authState.creds.registered) {
    if (config.usePairingCode) {
      if (!/^\d{10,15}$/.test(config.pairingNumber)) {
        console.error('Isi nomor bot dulu: config.js pairingNumber atau env BOT_NUMBER (format 62...).')
        process.exit(1)
      }
      await new Promise(r => setTimeout(r, 3000))
      const code = config.pairingCode || await conn.requestPairingCode(config.pairingNumber)
      console.log(`\nPairing code Rinara-MD: ${code}`)
      console.log('Di HP nomor bot: WhatsApp → Perangkat tertaut → Tautkan perangkat → Tautkan dengan nomor telepon → masukkan kode.\n')
    }
  }

  conn.ev.on('creds.update', saveCreds)
  conn.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr && !config.usePairingCode) qrcode.generate(qr, { small: true })
    if (connection === 'open') {
      console.log(`Rinara-MD terhubung. Mode: ${state.selfMode ? 'self (admin-only)' : 'public'}. Ketik ${config.prefix}menu dari nomor owner.`)
    }
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode
      if (code === DisconnectReason.loggedOut) {
        console.error('Sesi logout. Hapus folder sessions/ lalu start lagi buat pairing ulang.')
        process.exit(1)
      }
      console.log('Koneksi putus, menyambung lagi...')
      setTimeout(connect, 3000)
    }
  })
  conn.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return
    for (const msg of messages) await handleMessage(conn, msg).catch(e => console.error(e.message))
  })
  return conn
}

connect().catch(e => { console.error(e); process.exit(1) })

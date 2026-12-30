// Launcher Rinara-MD: jalankan main.js, restart otomatis kalau mati
// (command .restart owner memanfaatkan ini).
import { spawn } from 'child_process'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const here = dirname(fileURLToPath(import.meta.url))
let stopping = false

function start() {
  const child = spawn(process.execPath, [join(here, 'main.js'), ...process.argv.slice(2)], {
    cwd: here, stdio: 'inherit',
  })
  child.on('exit', (code) => {
    if (stopping) return
    console.log(`Rinara-MD berhenti (kode ${code}), restart dalam 3 detik...`)
    setTimeout(start, 3000)
  })
}
process.on('SIGINT', () => { stopping = true; process.exit(0) })
process.on('SIGTERM', () => { stopping = true; process.exit(0) })
start()

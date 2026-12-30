// Registry tools AKSPEN dinamis: bot membaca daftar tools web,
// tools baru di web otomatis muncul di .tools dan bisa dipakai
// lewat .tool <slug> <input> tanpa update kode bot.
import { config } from '../config.js'
import { card, section, cmd } from './ui.js'

let cache = { at: 0, tools: null }
export async function fetchRegistry(fetchFn = fetch) {
  if (cache.tools && Date.now() - cache.at < 10 * 60 * 1000) return cache.tools
  const res = await fetchFn(`${config.web}/api/v1/tools/registry`, {
    headers: { Accept: 'application/json', 'User-Agent': 'Rinara-MD/2.0' },
    signal: AbortSignal.timeout(20000),
  })
  if (!res.ok) throw new Error(`AKSPEN API HTTP ${res.status}`)
  const data = await res.json()
  cache = { at: Date.now(), tools: Array.isArray(data.tools) ? data.tools : [] }
  return cache.tools
}
export function _resetRegistryCache() { cache = { at: 0, tools: null } }

export function formatRegistry(tools) {
  const byCat = {}
  for (const t of tools) (byCat[t.category] ||= []).push(t)
  const lines = ['*Tools AKSPEN* — sama kayak web, otomatis terbaru.', 'Pakai: `.tool <slug> <input>`']
  for (const [cat, rows] of Object.entries(byCat)) {
    lines.push(section('🛠️', cat))
    for (const t of rows) lines.push(cmd(`.tool ${t.slug}`, t.name))
  }
  return card('TOOLS AKSPEN', lines.join('\n'))
}

export function findTool(tools, slug) {
  return tools.find(t => t.slug === slug?.toLowerCase())
}

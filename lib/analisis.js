// Analisis AKSPEN via WA: memakai AI web AKSPEN (provider panel
// admin di server), bot tidak pegang key provider. Cukup token
// bersama env AKSPEN_BOT_TOKEN (sama dengan env server AKSPEN).
export const MAX_CHARS = 12000
export const MIN_CHARS = 50
export const KINDS = {
  analisis: { label: 'Analisis Bab' },
  dialog: { label: 'Analisis Dialog' },
  narasi: { label: 'Analisis Narasi' },
}

export function botConfig(env = process.env) {
  return {
    web: (env.AKSPEN_API_URL || 'https://akspenrusa.my.id').replace(/\/$/, ''),
    token: env.AKSPEN_BOT_TOKEN || '',
  }
}

export async function analyze(kind, text, { env = process.env, fetchFn = fetch } = {}) {
  const { web, token } = botConfig(env)
  if (!token) {
    const e = new Error('ai_not_configured'); e.code = 'ai_not_configured'; throw e
  }
  const res = await fetchFn(`${web}/api/v1/bot/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Bot-Token': token },
    body: JSON.stringify({ kind, text }),
    signal: AbortSignal.timeout(120000),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const code = (typeof data?.error === 'string' ? data.error : data?.error?.code) || data?.code || `http_${res.status}`
    const e = new Error(code); e.code = code; e.status = res.status; throw e
  }
  const out = data?.reply?.trim()
  if (!out) throw new Error('AI kosong')
  let clean = out.replace(/\*\*/g, '').replace(/^#{1,6}\s*/gm, '')
  if (clean.length > 6500) clean = clean.slice(0, 6500).replace(/\s+\S*$/, '') + '\n…(dipotong)'
  return clean
}

import { readFileSync } from 'node:fs'

const base = 'https://community-staging-66f2.up.railway.app'
const path = '/api/meu-computador/digitacao'
const { familia, admin } = JSON.parse(readFileSync(process.env.ACEITE_CONTAS, 'utf8'))
const direct = { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(12000) }
const unauthenticated = await fetch(base + path, direct)
console.log('Sem sessão:', unauthenticated.status)
if (unauthenticated.status !== 401) process.exitCode = 1

let authorized = false
for (const [actor, account] of [['família', familia], ['equipe', admin]]) {
  if (!/^[^@\s]+@teste\.invalid$/i.test(account.email)) continue
  const login = await fetch(base + '/api/auth/login', {
    ...direct,
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: base },
    body: JSON.stringify({ email: account.email, password: account.password }),
  })
  console.log(actor, 'login:', login.status)
  if (login.status !== 200) continue
  const cookie = login.headers.getSetCookie().map((c) => c.split(';', 1)[0]).join('; ')
  if (!cookie) continue
  const opened = await fetch(base + '/meu-computador', { ...direct, headers: { cookie } })
  const html = await opened.text()
  const meta = (html.match(/<meta\b[^>]*\bname="sz-session"[^>]*>/i) ?? [])[0]
  const session = meta?.match(/\bcontent="([a-z0-9-]+)"/i)?.[1]
  console.log(actor, 'página:', opened.status, 'prova emitida:', Boolean(session))
  if (!session) continue
  const withoutProof = await fetch(base + path, { ...direct, headers: { cookie } })
  if (withoutProof.status !== 409) process.exitCode = 1
  console.log(actor, 'sessão sem prova:', withoutProof.status)
  const timings = []
  for (let i = 0; i < 5; i++) {
    const start = performance.now()
    const r = await fetch(base + path, {
      ...direct,
      headers: { cookie, 'x-sz-session': session, 'x-sz-viewer': account.userId },
    })
    const body = await r.json().catch(() => null)
    if (r.status !== 200 || body?.versao !== 1 || typeof body.faixas !== 'object') {
      console.log(actor, 'leitura autenticada indisponível:', r.status)
      break
    }
    if (!r.headers.get('cache-control')?.includes('no-store')) process.exitCode = 1
    timings.push(Math.round(performance.now() - start))
  }
  if (timings.length === 5) {
    authorized = true
    console.log(actor, 'leituras autenticadas no R2, em ms:', timings.join(', '))
  }
}
if (!authorized) process.exitCode = 1

import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { apiGet, apiSend } from '../../src/lib/api'
import { STEP_UP_PROOF_REFUSAL_CODES } from '../../src/lib/session-step-up'

if (typeof document === 'undefined') GlobalRegistrator.register({ url: 'http://localhost/' })

/**
 * "Confirme a sua identidade": a senha ou o código errado volta 401 com o código da recusa e fica
 * na tela; qualquer outro 401 (a sessão expirada) continua indo ao login, e só quem declara os
 * códigos ganha a exceção.
 */
const PAGE = 'http://localhost/admin/virada-das-criacoes'

async function withReply<T>(response: () => Response, work: () => Promise<T>) {
  const originalFetch = globalThis.fetch
  const originalUrl = window.location.href
  globalThis.fetch = Object.assign(async () => response(), {
    preconnect: originalFetch.preconnect,
  })
  try {
    // A navegação relativa precisa da origem do app (outro teste pode ter deixado about:blank).
    window.location.href = PAGE
    const outcome = await work().catch((error: unknown) => error)
    return { outcome, url: window.location.href }
  } finally {
    globalThis.fetch = originalFetch
    window.location.href = originalUrl
  }
}
const refusal =
  (code: string, status = 401) =>
  () =>
    Response.json({ error: { code, message: `Recusa ${code}.` } }, { status })
const confirm = () =>
  apiSend(
    '/api/session/step-up',
    'POST',
    { password: 'errada' },
    {
      refusalCodesOn401: STEP_UP_PROOF_REFUSAL_CODES,
    },
  )

test('a senha ou o código errado fica na tela, com o código e o recado da recusa', async () => {
  for (const code of STEP_UP_PROOF_REFUSAL_CODES) {
    const { outcome, url } = await withReply(refusal(code), confirm)
    expect(outcome).toEqual({ status: 401, code, message: `Recusa ${code}.` })
    expect(url).toBe(PAGE)
  }
})

test('a sessão que caiu, mesmo na confirmação, vai ao login', async () => {
  for (const reply of [
    refusal('UNAUTHENTICATED'),
    () => new Response(null, { status: 401 }),
    () => new Response('não é json', { status: 401 }),
  ]) {
    const { outcome, url } = await withReply(reply, confirm)
    expect(outcome).toEqual({ status: 401, code: 'UNAUTHORIZED', message: 'Sessão expirada.' })
    expect(url).toBe('http://localhost/login')
  }
})

test('sem os códigos declarados, todo 401 continua indo ao login', async () => {
  for (const work of [
    () => apiSend('/api/session/step-up', 'POST', { password: 'errada' }),
    () => apiGet('/api/creation-cut/status'),
  ]) {
    const { outcome, url } = await withReply(refusal('INVALID_CREDENTIALS'), work)
    expect(outcome).toEqual({ status: 401, code: 'UNAUTHORIZED', message: 'Sessão expirada.' })
    expect(url).toBe('http://localhost/login')
  }
  // Os outros erros seguem como sempre (sem login).
  const { outcome, url } = await withReply(refusal('RATE_LIMITED', 429), confirm)
  expect(outcome).toEqual({ status: 429, code: 'RATE_LIMITED', message: 'Recusa RATE_LIMITED.' })
  expect(url).toBe(PAGE)
})

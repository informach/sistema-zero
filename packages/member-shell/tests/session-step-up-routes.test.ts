import { describe, expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))

const { createSessionStepUpRoutes } = await import('../src/routes/session-step-up')

const OWNER = {
  id: 'user-1',
  email: 'responsavel@example.com',
  firstName: 'Resp',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  regularSessionId: 'sid-1',
}

/** O formato que o Auth devolve em `POST /auth/session/step-up`: só o access, sem refresh. */
const AUTH_STEP_UP_BODY = {
  tokens: {
    accessToken: 'access-novo',
    tokenType: 'Bearer',
    expiresIn: 900,
    refreshExpiresIn: 3600,
  },
}

function routes(upstream: { status: number; body: unknown }) {
  const written: unknown[] = []
  const sent: unknown[] = []
  const built = createSessionStepUpRoutes({
    session: {
      getSession: async () => OWNER,
      setAccessCookie: async (tokens: unknown) => {
        written.push(tokens)
      },
    },
    gateway: {
      // A prova nunca vai pela chamada que gira o refresh e repete em 401.
      gatewayFetch: async () => {
        throw new Error('a prova não pode ir pelo gatewayFetch')
      },
      gatewayFetchOnce: async (path: string, init?: unknown) => {
        sent.push({ path, init })
        return upstream
      },
    },
  } as never)
  return { built, written, sent }
}

function confirm(body: unknown) {
  return new Request('https://familia.test/api/familia/confirmar', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

describe('confirmação de login recente do Família', () => {
  test('a resposta do Auth sem refresh regrava só o access e confirma', async () => {
    const { built, written, sent } = routes({ status: 200, body: AUTH_STEP_UP_BODY })
    const res = await built.sessionStepUp.POST(confirm({ password: 'senha' }))
    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual({ ok: true })
    expect(written).toEqual([AUTH_STEP_UP_BODY.tokens])
    expect(sent).toEqual([
      { path: '/auth/session/step-up', init: { method: 'POST', body: { password: 'senha' } } },
    ])
  })

  test('corpo do Auth sem access válido não grava nada e responde indisponível', async () => {
    const { built, written } = routes({ status: 200, body: { tokens: { tokenType: 'Bearer' } } })
    const res = await built.sessionStepUp.POST(confirm({ code: '123456' }))
    expect(res.status).toBe(503)
    expect(written).toEqual([])
  })

  test('senha errada volta como o Auth respondeu, sem gravar cookie', async () => {
    const refused = { error: { code: 'INVALID_CREDENTIALS' } }
    const { built, written, sent } = routes({ status: 401, body: refused })
    const res = await built.sessionStepUp.POST(confirm({ password: 'errada' }))
    expect(res.status).toBe(401)
    await expect(res.json()).resolves.toEqual(refused)
    expect(written).toEqual([])
    // Uma tentativa errada conta uma vez: a prova foi mandada uma vez só.
    expect(sent).toHaveLength(1)
  })
})

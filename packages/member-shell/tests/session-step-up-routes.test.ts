import { describe, expect, mock, test } from 'bun:test'
import type { SessionUser } from '../src/lib/types'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

mock.module('server-only', () => ({}))

const { createSessionStepUpRoutes } = await import('../src/routes/session-step-up')

const OWNER: SessionUser = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'responsavel@example.invalid',
  firstName: 'Resp',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  regularSessionId: '22222222-2222-4222-8222-222222222222',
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

function routes(upstream: GatewayResponse<unknown>, session: SessionUser | null = OWNER) {
  const written: unknown[] = []
  const sent: unknown[] = []
  const codeRequests: string[] = []
  const built = createSessionStepUpRoutes({
    session: {
      getSession: async () => session,
      setAccessCookie: async (tokens: unknown) => {
        written.push(tokens)
      },
    },
    gateway: {
      // A prova nunca vai pela chamada que gira o refresh e repete em 401.
      gatewayFetch: async <T = unknown>(path: string) => {
        if (path !== '/auth/session/step-up/request')
          throw new Error('a prova não pode ir pelo gatewayFetch')
        codeRequests.push(path)
        return upstream as GatewayResponse<T>
      },
      gatewayFetchOnce: async <T = unknown>(path: string, init?: CallOpts) => {
        sent.push({ path, init })
        return upstream as GatewayResponse<T>
      },
    },
  })
  return { built, written, sent, codeRequests }
}

function confirm(body: unknown, document: string | null = OWNER.regularSessionId ?? null) {
  return new Request('https://familia.test/api/familia/confirmar', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(document ? { 'x-sz-session': document } : {}),
    },
    body: JSON.stringify(body),
  })
}

describe('confirmação de login recente do Família', () => {
  test('envio do código confere o documento antes de chamar o Auth e preserva o cooldown', async () => {
    const f = routes({ status: 200, body: { ok: true, sent: false } })
    for (const document of [null, '33333333-3333-4333-8333-333333333333']) {
      expect((await f.built.sessionStepUpRequest.POST(confirm({}, document))).status).toBe(409)
    }
    expect(f.codeRequests).toEqual([])
    const response = await f.built.sessionStepUpRequest.POST(confirm({}))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true, sent: false })
    expect(f.codeRequests).toEqual(['/auth/session/step-up/request'])
    expect(f.written).toEqual([])
  })

  test('sem sessão própria utilizável, nenhuma confirmação ou emissão é encaminhada', async () => {
    for (const session of [null, { ...OWNER, status: 'blocked' as const }]) {
      const f = routes({ status: 200, body: AUTH_STEP_UP_BODY }, session)
      expect((await f.built.sessionStepUp.POST(confirm({ code: '012345' }))).status).toBe(
        session ? 403 : 401,
      )
      expect((await f.built.sessionStepUpRequest.POST(confirm({}))).status).toBe(
        session ? 403 : 401,
      )
      expect(f.sent).toEqual([])
      expect(f.codeRequests).toEqual([])
      expect(f.written).toEqual([])
    }
  })

  test('resposta inválida do emissor não vira sucesso com sent:false', async () => {
    for (const body of [null, {}, { ok: true, sent: 'sim' }]) {
      const f = routes({ status: 200, body })
      const response = await f.built.sessionStepUpRequest.POST(confirm({}))
      expect(response.status).toBe(503)
      expect(await response.json()).toEqual({ error: { code: 'SERVICE_UNAVAILABLE' } })
      expect(f.written).toEqual([])
    }
  })
  test('confirmar não consome prova nem escreve cookie de outro documento', async () => {
    for (const document of [null, '33333333-3333-4333-8333-333333333333']) {
      const f = routes({ status: 200, body: AUTH_STEP_UP_BODY })
      const response = await f.built.sessionStepUp.POST(confirm({ code: '012345' }, document))
      expect(response.status).toBe(409)
      expect(await response.json()).toMatchObject({ error: { code: 'SESSION_CHANGED' } })
      expect(f.sent).toEqual([])
      expect(f.written).toEqual([])
    }
  })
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

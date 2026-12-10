import { describe, expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))

const { createSupportChildViewRoutes } = await import('../src/routes/support-child-view')

const CHILD = '33333333-3333-4333-8333-333333333333'
const TOKENS = {
  accessToken: 'a',
  refreshToken: 'r',
  tokenType: 'Bearer',
  expiresIn: 900,
  refreshExpiresIn: 1800,
}

function routes(user: unknown, upstream = { status: 200, body: { tokens: TOKENS } as unknown }) {
  const sent: unknown[] = []
  const loggedOut: string[] = []
  const written: unknown[] = []
  const built = createSupportChildViewRoutes({
    session: {
      getSession: async () => user,
      getRefreshToken: async () => 'refresh-suporte',
      setSessionCookies: async (tokens: unknown) => {
        written.push(tokens)
      },
    },
    gateway: {
      gatewayFetch: async (path: string, init?: unknown) => {
        sent.push({ path, init })
        return upstream
      },
      logoutRequest: async (refresh: string) => {
        loggedOut.push(refresh)
        return true
      },
    },
  } as never)
  return { built, sent, loggedOut, written }
}

const params = Promise.resolve({ id: CHILD })
const support = { id: 'conta-1', act: { sub: 'admin-1', mode: 'readonly' } }

describe('suporte na área da criança (BFF do Kids)', () => {
  test('só a sessão de suporte da conta lista e entra', async () => {
    for (const user of [
      null,
      { id: 'conta-1' },
      { ...support, kids: { kind: 'support' } },
      { ...support, activeProfile: { id: CHILD } },
    ]) {
      const { built, sent } = routes(user)
      expect((await built.supportChildren.GET()).status).toBeGreaterThanOrEqual(401)
      expect(
        (await built.supportChildView.POST(new Request('https://kids.test'), { params })).status,
      ).toBeGreaterThanOrEqual(401)
      expect(sent).toEqual([])
    }
  })

  test('entra com o refresh da sessão de suporte, encerra a sessão anterior e grava a da criança', async () => {
    const { built, sent, loggedOut, written } = routes(support)
    const res = await built.supportChildView.POST(new Request('https://kids.test'), { params })
    expect(res.status).toBe(200)
    expect(sent).toEqual([
      {
        path: `/auth/support/children/${CHILD}/view`,
        init: { method: 'POST', body: { refreshToken: 'refresh-suporte' } },
      },
    ])
    expect(loggedOut).toEqual(['refresh-suporte'])
    expect(written).toEqual([TOKENS])
  })

  test('sem a autorização da família, devolve a recusa do Auth e não troca nada', async () => {
    const refused = { error: { code: 'SUPPORT_CHILD_VIEW_NOT_ALLOWED' } }
    const { built, loggedOut, written } = routes(support, { status: 403, body: refused })
    const res = await built.supportChildView.POST(new Request('https://kids.test'), { params })
    expect(res.status).toBe(403)
    await expect(res.json()).resolves.toEqual(refused)
    expect(loggedOut).toEqual([])
    expect(written).toEqual([])
  })
})

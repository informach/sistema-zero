import { expect, test } from 'bun:test'
import type { SessionUser } from '../src/lib/types'
import { createGamificationLeagueRoutes } from '../src/routes/gamification-league'

const profileId = '11111111-1111-4111-8111-111111111111'
const sessionId = '33333333-3333-4333-8333-333333333333'
function fixture(
  options: { body?: unknown; abort?: AbortController; user?: SessionUser | null } = {},
) {
  const user: SessionUser = {
    id: profileId,
    email: '',
    firstName: 'Perfil',
    lastName: '',
    role: 'customer',
    status: 'active',
    app: 'kids',
    sessionExpiresAt: '2099-01-01T00:00:00.000Z',
    kids: { kind: 'student', sessionId, deviceId: profileId, grantId: profileId },
    activeProfile: { accountId: '22222222-2222-4222-8222-222222222222' },
  }
  let reads = 0
  const route = createGamificationLeagueRoutes({
    session: {
      getSession: async () => (options.user === undefined ? user : options.user),
      verifyAccessToken: async () => ({ ok: false, expired: true }),
    },
    gateway: {
      refreshSession: async () => ({ state: 'invalid' }),
      gatewayFetchReadonly: async (path, opts) => {
        reads++
        expect(path).toBe('/members/gamification/league/me')
        expect(opts?.query).toEqual({ audience: 'kids', view: 'position' })
        options.abort?.abort()
        return {
          status: 200,
          body: options.body ?? { tier: 'ouro', myPosition: 4, entries: [{ firstName: 'Colega' }] },
        }
      },
    },
  })
  return {
    reads: () => reads,
    get: (sid: string | null = sessionId) =>
      route.GET(
        new Request('http://kids.test/api/members/gamification/league', {
          headers: sid ? { 'x-sz-session': sid } : {},
          signal: options.abort?.signal,
        }),
      ),
  }
}

test('a posição própria exclui colegas e nunca permite cache', async () => {
  const f = fixture(),
    reply = await f.get()
  expect(reply.status).toBe(200)
  expect(await reply.json()).toEqual({ league: { tier: 'ouro', position: 4 } })
  expect(reply.headers.get('cache-control')).toBe('private, no-store')
  expect(f.reads()).toBe(1)
})
test('a sessão do documento é obrigatória antes de consultar a liga', async () => {
  for (const sid of [null, profileId]) {
    const f = fixture()
    expect((await f.get(sid)).status).toBe(409)
    expect(f.reads()).toBe(0)
  }
  const anonymous = fixture({ user: null })
  expect((await anonymous.get()).status).toBe(401)
  expect(anonymous.reads()).toBe(0)
})
test('fonte incompleta ou sem posição não inventa uma classificação', async () => {
  for (const body of [
    { tier: 'ouro', myPosition: 0 },
    { tier: 'ouro', myPosition: '4' },
    { myPosition: 4 },
  ]) {
    const f = fixture({ body })
    expect(await (await f.get()).json()).toEqual({ league: null })
  }
})
test('cancelamento durante a consulta não entrega a posição', async () => {
  const f = fixture({ abort: new AbortController() })
  expect((await f.get()).status).toBe(499)
})

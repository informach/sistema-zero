import { describe, expect, mock, test } from 'bun:test'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createShellRoutes } = await import('../src/routes')
const { createProfilesClient } = await import('../src/server/clients')

// A criança troca o PRÓPRIO apelido (24/11/2026): o BFF renova a sessão para o menu,
// que lê o apelido da claim `pfl`, mostrar o novo sem esperar o access token vencer.
const CHILD = '22222222-2222-4222-8222-222222222222'
const SIBLING = '33333333-3333-4333-8333-333333333333'
const base: SessionUser = {
  id: CHILD,
  email: '',
  firstName: '',
  lastName: '',
  role: 'customer',
  status: 'active',
}
const child: SessionUser = { ...base, activeProfile: { accountId: 'parent', name: 'Fada Azul' } }
const parent: SessionUser = { ...base, id: 'parent' }

function setup(
  user: SessionUser,
  upstreamStatus = 200,
  renewal: 'renewed' | 'unavailable' = 'renewed',
) {
  let refreshes = 0
  const profiles = createProfilesClient({
    gatewayFetch: async () => ({ status: upstreamStatus, body: { profile: { id: CHILD } } }),
  } as never)
  const routes = createShellRoutes({
    session: { getSession: async () => user },
    gateway: {
      refreshSession: async () => {
        refreshes++
        return renewal === 'renewed'
          ? { state: 'renewed', accessToken: 'novo' }
          : { state: 'unavailable' }
      },
    },
    profiles,
  } as never)
  const patch = (id: string, body: unknown) =>
    routes.profileUpdate.PATCH(
      new Request(`https://kids.test/api/profiles/${id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({ id }) },
    )
  return { patch, refreshes: () => refreshes }
}

describe('troca do apelido renova a sessão de perfil', () => {
  test('a criança muda o próprio apelido → renova uma vez', async () => {
    const { patch, refreshes } = setup(child)
    expect((await patch(CHILD, { publicNickname: 'Raio Verde' })).status).toBe(200)
    expect(refreshes()).toBe(1)
  })
  test('renovação indisponível preserva a resposta do apelido já gravado', async () => {
    const { patch, refreshes } = setup(child, 200, 'unavailable')
    expect((await patch(CHILD, { publicNickname: 'Raio Verde' })).status).toBe(200)
    expect(refreshes()).toBe(1)
  })
  test('só o telefone não renova', async () => {
    const { patch, refreshes } = setup(child)
    expect((await patch(CHILD, { whatsapp: '+5511999990000' })).status).toBe(200)
    expect(refreshes()).toBe(0)
  })
  test('recusa do Auth não renova', async () => {
    const { patch, refreshes } = setup(child, 403)
    expect((await patch(CHILD, { publicNickname: 'Raio Verde' })).status).toBe(403)
    expect(refreshes()).toBe(0)
  })
  test('sessão da conta (pai editando) e perfil de outro id não renovam', async () => {
    const pai = setup(parent)
    expect((await pai.patch(CHILD, { publicNickname: 'Raio Verde' })).status).toBe(200)
    expect(pai.refreshes()).toBe(0)
    const outro = setup(child)
    await outro.patch(SIBLING, { publicNickname: 'Raio Verde' })
    expect(outro.refreshes()).toBe(0)
  })
})

test.each([
  1, 3,
])('PATCH depois de %s rotações não reinstala claims cacheadas anteriores', async (initialRotations) => {
  const { createGatewayModule } = await import('../src/server/gateway')
  const { refreshTokens } = await import('../src/server/refresh')
  const originalFetch = globalThis.fetch
  const ancestor = 'ancestor-' + crypto.randomUUID()
  const requested: string[] = []
  const used = new Set<string>()
  const cookies: import('../src/server/session').AuthTokens[] = []
  let nickname = 'Fada Azul'
  globalThis.fetch = new Proxy(originalFetch, {
    async apply(_target, _receiver, args) {
      if (new URL(String(args[0])).pathname !== '/auth/refresh') throw Error('HTTP inesperado')
      const body: unknown = JSON.parse(String(args[1]?.body))
      if (
        !body ||
        typeof body !== 'object' ||
        !('refreshToken' in body) ||
        typeof body.refreshToken !== 'string'
      )
        throw Error('Refresh esperado')
      const token = body.refreshToken
      requested.push(token)
      if (used.has(token)) return Response.json({ error: 'reused' }, { status: 401 })
      used.add(token)
      return Response.json({
        tokens: {
          accessToken: 'access:' + nickname,
          refreshToken: 'successor-' + crypto.randomUUID(),
          tokenType: 'Bearer',
          expiresIn: 900,
          refreshExpiresIn: 1209600,
        },
      })
    },
  })
  try {
    let proxyTokens = await refreshTokens(ancestor)
    if (typeof proxyTokens === 'string') throw Error('Rotação do proxy esperada')
    for (let index = 1; index < initialRotations; index++) {
      const next = await refreshTokens(proxyTokens.refreshToken)
      if (typeof next === 'string') throw Error('Sucessor do proxy esperado')
      proxyTokens = next
    }
    const beforeMutation = [...requested]
    const session = {
      getSession: async () => child,
      getRefreshToken: async () => ancestor,
      setSessionCookies: async (tokens: import('../src/server/session').AuthTokens) => {
        cookies.push(tokens)
      },
      clearSessionCookies: async () => {
        throw Error('Não deve invalidar a família')
      },
    }
    const gateway = createGatewayModule(session as never)
    const profiles = createProfilesClient({
      gatewayFetch: async () => {
        nickname = 'Raio Verde'
        return { status: 200, body: { profile: { id: CHILD, publicNickname: nickname } } }
      },
    } as never)
    const routes = createShellRoutes({ session, gateway, profiles } as never)
    const response = await routes.profileUpdate.PATCH(
      new Request('https://kids.test/api/profiles/' + CHILD, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ publicNickname: 'Raio Verde' }),
      }),
      { params: Promise.resolve({ id: CHILD }) },
    )
    expect(response.status).toBe(200)
    expect(cookies.at(-1)?.accessToken).toBe('access:Raio Verde')
    expect(requested).toEqual([...beforeMutation, proxyTokens.refreshToken])
    const replay = await refreshTokens(ancestor)
    expect(typeof replay === 'object' && replay.accessToken).toBe('access:Raio Verde')
    const confirmed = cookies.at(-1)
    if (!confirmed || typeof replay !== 'object') throw new Error('Missing confirmed token pair')
    expect(replay.refreshToken).toBe(confirmed.refreshToken)
  } finally {
    globalThis.fetch = originalFetch
  }
})

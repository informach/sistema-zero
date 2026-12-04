import { expect, test } from 'bun:test'
import { createFamilyShowcaseRosterHttpGateway } from '../../src/infrastructure/gateways/family-showcase-roster-http.gateway'

const viewer = '11111111-1111-4111-8111-111111111111'
const session = '22222222-2222-4222-8222-222222222222'
const child = '33333333-3333-4333-8333-333333333333'

function gateway(respond: () => Response) {
  const seen: { url: string; init: RequestInit }[] = []
  const source = createFamilyShowcaseRosterHttpGateway({
    baseUrl: 'http://auth.internal:3002',
    internalToken: 'token-interno-de-teste',
    timeoutMs: 1000,
    fetchImpl: async (url, init) => {
      seen.push({ url: url.toString(), init })
      return respond()
    },
  })
  return { source, seen }
}

test('chama o Auth com o ator e o token interno e devolve o roster do contrato', async () => {
  const roster = { viewerId: viewer, adults: [viewer], children: [child] }
  const { source, seen } = gateway(() => Response.json(roster))
  expect(await source.read({ userId: viewer, sessionId: session })).toEqual(roster)
  expect(seen).toHaveLength(1)
  expect(seen[0]?.url).toBe('http://auth.internal:3002/auth/internal/family-showcase-roster')
  expect(seen[0]?.init.method).toBe('POST')
  expect(seen[0]?.init.redirect).toBe('error')
  expect((seen[0]?.init.headers as Record<string, string>)['x-internal-token']).toBe(
    'token-interno-de-teste',
  )
  expect(JSON.parse(String(seen[0]?.init.body))).toEqual({
    actor: { userId: viewer, sessionId: session },
  })
})

test('status, contrato ou outro viewer lançam (a rota vira 503)', async () => {
  const actor = { userId: viewer, sessionId: session }
  await expect(
    gateway(() => new Response('{}', { status: 404 })).source.read(actor),
  ).rejects.toThrow()
  await expect(
    gateway(() => Response.json({ viewerId: viewer, adults: [], children: [] })).source.read(actor),
  ).rejects.toThrow()
  await expect(
    gateway(() => Response.json({ viewerId: child, adults: [child], children: [] })).source.read(
      actor,
    ),
  ).rejects.toThrow()
})

test('recusa base que não é http(s)', () => {
  expect(() =>
    createFamilyShowcaseRosterHttpGateway({
      baseUrl: 'file:///etc',
      internalToken: 'x',
      timeoutMs: 1,
    }),
  ).toThrow()
})

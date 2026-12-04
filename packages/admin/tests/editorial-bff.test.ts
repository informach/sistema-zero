import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * Publicação no BFF (melhoria do admin, Lote 8): a resposta passa pelo contrato estrito do core e
 * id ou chave inválida nem chega ao gateway.
 */
mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../src/server/gateway')) }
let reply: { status: number; body: unknown } = { status: 200, body: {} }
const calls: string[] = []
mock.module('../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (path: string) => {
    calls.push(path)
    return reply
  },
}))
afterAll(() => mock.module('../src/server/gateway', () => originalGateway))

const {
  listEditorialItems,
  setEditorialCheck,
  getContentRoles,
  updateEditorialTrack,
  editorialTrackStats,
} = await import('../src/server/editorial')

beforeEach(() => {
  calls.length = 0
})

describe('Publicação no BFF', () => {
  test('lista no contrato passa; campo a mais vira 502', async () => {
    reply = { status: 200, body: { items: [], capped: false } }
    expect((await listEditorialItems()).status).toBe(200)
    reply = { status: 200, body: { items: [], capped: false, segredo: 1 } }
    expect((await listEditorialItems()).status).toBe(502)
    reply = { status: 409, body: { error: { code: 'EDITORIAL_VERSION_CONFLICT' } } }
    expect((await listEditorialItems()).status).toBe(409)
  })

  test('id, chave ou alvo inválido nem chega ao gateway', async () => {
    expect((await setEditorialCheck('../x', 'revisao_final', {})).status).toBe(404)
    expect(
      (await setEditorialCheck('11111111-1111-4111-8111-111111111111', 'A/B', {})).status,
    ).toBe(404)
    expect((await getContentRoles('family', '11111111-1111-4111-8111-111111111111')).status).toBe(
      404,
    )
    expect(calls).toEqual([])
  })

  test('trilha com id inválido nem chega ao gateway; resposta fora do contrato vira 502', async () => {
    expect((await updateEditorialTrack('../x', {})).status).toBe(404)
    expect((await editorialTrackStats('nada')).status).toBe(404)
    expect(calls).toEqual([])
    reply = { status: 200, body: { trackId: 'x', started: 3 } }
    expect((await editorialTrackStats('11111111-1111-4111-8111-111111111111')).status).toBe(502)
  })
})

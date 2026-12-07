import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'

/**
 * Quem já começou a trilha no BFF (lote FE): id que não é UUID nem chega ao gateway, a resposta
 * passa pelo contrato estrito do core e a rota nunca guarda em cache.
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

const { getBandTrackStartStats } = await import('../src/server/band-authoring')
const { GET } = await import('../src/app/api/members/faixas/trilhas/[id]/quem-comecou/route')

const TRACK = '11111111-1111-4111-8111-111111111111'
const stats = { trackId: TRACK, started: 14, continued: null, courses: [] }

beforeEach(() => {
  calls.length = 0
})

describe('quem já começou a trilha no BFF', () => {
  test('no contrato passa; a rota do Members é a das trilhas por faixa', async () => {
    reply = { status: 200, body: stats }
    expect(await getBandTrackStartStats(TRACK)).toEqual({ status: 200, body: stats })
    expect(calls).toEqual([`/members/admin/band-tracks/${TRACK}/stats`])
  })

  test('id inválido nem chega ao gateway', async () => {
    expect((await getBandTrackStartStats('../x')).status).toBe(404)
    expect((await getBandTrackStartStats('nada')).status).toBe(404)
    expect(calls).toEqual([])
  })

  test('fora do contrato vira 502: campo a mais, número quebrado ou a trilha errada', async () => {
    for (const body of [
      { ...stats, segredo: 1 },
      { ...stats, started: 3.5 },
      { trackId: TRACK, started: 3 },
      { ...stats, trackId: '22222222-2222-4222-8222-222222222222' },
    ]) {
      reply = { status: 200, body }
      expect((await getBandTrackStartStats(TRACK)).status).toBe(502)
    }
    // O erro do Members passa como veio (a rota normaliza o envelope).
    reply = { status: 404, body: { error: { code: 'BAND_TRACK_NOT_FOUND', message: 'Não.' } } }
    expect((await getBandTrackStartStats(TRACK)).status).toBe(404)
  })

  test('a rota repassa sem cache', async () => {
    reply = { status: 200, body: stats }
    const response = await GET(new Request('http://admin.test'), {
      params: Promise.resolve({ id: TRACK }),
    })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual(stats)
  })
})

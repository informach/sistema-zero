import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { BandTrackStartStats } from '@sistemazero/core/band-tracks'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { BandTrackError } from '../../src/domain/band-tracks/band-tracks'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { bandAuthoringRoutes } from '../../src/interfaces/http/routes/band-authoring.routes'

/**
 * Quem já começou a trilha (lote FE): `GET /members/admin/band-tracks/:id/stats`, só leitura da
 * equipe pela sessão própria (a mesma guarda das outras leituras da autoria das trilhas).
 */
const TOKEN = 'band-track-stats-token'
const TRACK = randomUUID()

function app() {
  const asked: string[] = []
  const stats = async (id: string): Promise<BandTrackStartStats> => {
    asked.push(id)
    if (id !== TRACK)
      throw new BandTrackError('BAND_TRACK_NOT_FOUND', 'Não encontramos esta trilha.')
    return { trackId: id, started: 14, continued: null, courses: [] }
  }
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = result.status
      return result.body
    })
    .use(
      bandAuthoringRoutes({
        bands: {} as never,
        tracks: { stats } as never,
        learnerTracks: {} as never,
        tools: {} as never,
        internalToken: TOKEN,
        requireAdminEnabled: true,
      }),
    )
  const get = (path: string, headers: Record<string, string>) =>
    server.handle(new Request(`http://members.test${path}`, { headers }))
  return { get, asked }
}

const team = (role: string, extra: Record<string, string> = {}): Record<string, string> => ({
  'x-internal-token': TOKEN,
  'x-auth-user-id': randomUUID(),
  'x-auth-user-role': role,
  'x-auth-user-status': 'active',
  'x-auth-user-name': encodeURIComponent('Júlio Prado'),
  ...extra,
})

describe('quem já começou a trilha (lote FE)', () => {
  test('a equipe lê o número com o piso aplicado; sem cache', async () => {
    const { get, asked } = app()
    const response = await get(
      `/members/admin/band-tracks/${TRACK.toUpperCase()}/stats`,
      team('staff'),
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual({
      trackId: TRACK,
      started: 14,
      continued: null,
      courses: [],
    })
    // O id chega minúsculo ao serviço.
    expect(asked).toEqual([TRACK])
  })

  test('cliente, sessão em nome de outra pessoa, sem token interno: não entra', async () => {
    const { get, asked } = app()
    const path = `/members/admin/band-tracks/${TRACK}/stats`
    expect((await get(path, team('customer'))).status).toBe(403)
    expect((await get(path, team('professor'))).status).toBe(403)
    expect(
      (await get(path, team('admin', { 'x-auth-impersonator-id': randomUUID() }))).status,
    ).toBe(403)
    const { 'x-internal-token': _token, ...semToken } = team('admin')
    expect((await get(path, semToken)).status).toBe(401)
    expect(asked).toEqual([])
  })

  test('id que não é UUID não chega ao serviço; trilha que não existe é 404', async () => {
    const { get, asked } = app()
    expect((await get('/members/admin/band-tracks/nada/stats', team('admin'))).status).toBe(400)
    expect(asked).toEqual([])
    expect(
      (await get(`/members/admin/band-tracks/${randomUUID()}/stats`, team('admin'))).status,
    ).toBe(404)
  })
})

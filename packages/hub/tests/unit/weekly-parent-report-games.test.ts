import { expect, test } from 'bun:test'
import {
  canonicalParentReportGamesAuthorization,
  ParentReportGamesAuthorityRequestSchema,
} from '@sistemazero/core/parent-report-delivery/games'
import { sha256Hex } from '@sistemazero/core/security'
import { weeklyParentReportGamesFixture } from '../../../core/tests/fixtures/weekly-parent-report-games'
import { WeeklyParentReportGamesService } from '../../src/application/reports/weekly-parent-report-games.service'
import {
  HubActorIdentityDeniedError,
  HubActorIdentityUnavailableError,
} from '../../src/domain/identity/hub-actor-identity'
import { createWeeklyParentReportGamesAuthority } from '../../src/infrastructure/gateways/weekly-parent-report-games-authority.gateway'

type SourceFetch = NonNullable<
  Parameters<typeof createWeeklyParentReportGamesAuthority>[0]['fetchImpl']
>

function fixture() {
  const f = weeklyParentReportGamesFixture()
  const fetchImpl: SourceFetch = async (_url, init) => {
    const request = ParentReportGamesAuthorityRequestSchema.parse(JSON.parse(String(init?.body))),
      result = {
        state: 'authorized' as const,
        scope: { guardian: request.scope.guardian, children: request.scope.children },
      }
    expect(new Headers(init?.headers).get('x-consumer-id')).toBe('hub-parent-report')
    expect(init?.redirect).toBe('error')
    expect(init?.cache).toBe('no-store')
    return Response.json({
      source: 'auth-weekly-parent-report-games-v1',
      request,
      result,
      validUntil: request.window.validUntil,
      snapshotHash: sha256Hex(canonicalParentReportGamesAuthorization({ request, result })),
    })
  }
  const authority = (send = fetchImpl) =>
    createWeeklyParentReportGamesAuthority({
      baseUrl: 'http://auth',
      internalToken: 'private',
      clock: f.clock,
      fetchImpl: send,
    })
  return { ...f, authority, fetchImpl }
}
test('um RPC qualifica toda a coorte sem criar ator; janela original não renova', async () => {
  const f = fixture(),
    scope = await f.authority().authorize(f.request)
  expect(scope.guardianId).toBe(f.guardian)
  expect(scope.subjects.map((subject) => subject.creatorAccountSnapshotId)).toEqual([
    f.creator,
    f.creator,
  ])
  expect(scope.subjects.map((subject) => subject.subjectCreatedAt)).toEqual([f.birth, f.birth])
  f.setTime(Date.parse(f.request.window.validUntil))
  expect(() => scope.assertCurrent()).toThrow(HubActorIdentityUnavailableError)
  f.setTime(Date.parse(f.request.window.checkedAt))
  expect(() => scope.assertCurrent()).toThrow(HubActorIdentityUnavailableError)
})
test('Auth denied é distinto de transporte indisponível e não consulta o reader', async () => {
  const f = fixture(),
    fetchImpl: SourceFetch = async (_url, init) => {
      const request = ParentReportGamesAuthorityRequestSchema.parse(JSON.parse(String(init?.body))),
        result = { state: 'denied' as const }
      return Response.json({
        source: 'auth-weekly-parent-report-games-v1',
        request,
        result,
        validUntil: request.window.validUntil,
        snapshotHash: sha256Hex(canonicalParentReportGamesAuthorization({ request, result })),
      })
    }
  let reads = 0
  const service = new WeeklyParentReportGamesService(f.authority(fetchImpl), {
    async read() {
      reads++
      throw new Error('O reader não pode ser chamado após recusa.')
    },
  })
  expect(await service.read(f.request).catch((error) => error)).toBeInstanceOf(
    HubActorIdentityDeniedError,
  )
  expect(reads).toBe(0)
  expect(
    await f
      .authority(async () => new Response(null, { status: 503 }))
      .authorize(f.request)
      .catch((error) => error),
  ).toBeInstanceOf(HubActorIdentityUnavailableError)
})
test('prazo que vence no RPC, JSON ou após reader falha fechado', async () => {
  const f = fixture()
  const source = f.authority(async (url, init) => {
    const response = await f.fetchImpl(url, init)
    f.setTime(Date.parse(f.request.window.validUntil))
    return response
  })
  expect(await source.authorize(f.request).catch((error) => error)).toBeInstanceOf(
    HubActorIdentityUnavailableError,
  )
  f.setTime(Date.parse(f.request.window.checkedAt))
  const service = new WeeklyParentReportGamesService(f.authority(), {
    async read(scope) {
      f.setTime(Date.parse(f.request.window.validUntil))
      return scope.subjects.map((subject) => ({
        subject,
        kind: 'showcase',
        legacyState: 'known',
        items: [],
        nextCursor: null,
        hasMore: false,
      }))
    },
  })
  expect(await service.read(f.request).catch((error) => error)).toBeInstanceOf(
    HubActorIdentityUnavailableError,
  )
})

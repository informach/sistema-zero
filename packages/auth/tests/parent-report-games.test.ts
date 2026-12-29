import { expect, test } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import {
  canonicalParentReportAuthorization,
  ParentReportAuthorizationSchema,
} from '@sistemazero/core/parent-report-delivery'
import {
  PARENT_REPORT_GAMES_AUTHORITY_PATH,
  ParentReportGamesAuthorityRequestSchema,
} from '@sistemazero/core/parent-report-delivery/games'
import { sha256Hex } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { weeklyParentReportGamesFixture } from '../../core/tests/fixtures/weekly-parent-report-games'
import { ParentReportGamesService } from '../src/application/internal/parent-report-games.service'
import type { ParentReportDeliveryRepository } from '../src/domain/ports/parent-report-delivery.port'
import { ParentReportDeliveryUnavailableError } from '../src/domain/profile/parent-report-delivery.errors'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { parentReportGamesRoutes } from '../src/interfaces/http/routes/parent-report-games.routes'

function fixture() {
  const f = weeklyParentReportGamesFixture(),
    request = ParentReportGamesAuthorityRequestSchema.parse({
      purpose: 'weekly_parent_report_games_authorization_v1',
      operationId: f.request.operationId,
      scope: f.request.scope,
      window: f.request.window,
    })
  const repository: Pick<ParentReportDeliveryRepository, 'authorize'> = {
    async authorize(sourceRequest) {
      const result = {
        state: 'authorized' as const,
        recipient: {
          accountId: f.guardian,
          generationCreatedAt: f.birth,
          name: 'PRIVATE GUARDIAN NAME',
          email: 'private-contact@example.invalid',
        },
        children: f.request.scope.children.map((child) => ({
          ...child,
          name: 'PRIVATE CHILD NAME',
        })),
      }
      return ParentReportAuthorizationSchema.parse({
        source: 'auth-weekly-parent-report-v1',
        request: sourceRequest,
        result,
        validUntil: sourceRequest.window.validUntil,
        snapshotHash: sha256Hex(
          canonicalParentReportAuthorization({ request: sourceRequest, result }),
        ),
      })
    },
  }
  return { ...f, request, repository, service: new ParentReportGamesService(repository, f.clock) }
}
test('façade reutiliza a fonte exata e devolve escopo sem nomes, email ou SID', async () => {
  const f = fixture(),
    answer = await f.service.authorize(f.request)
  expect(answer.result).toEqual({
    state: 'authorized',
    scope: { guardian: f.request.scope.guardian, children: f.request.scope.children },
  })
  expect(JSON.stringify(answer)).not.toContain('PRIVATE')
  expect(JSON.stringify(answer)).not.toContain('example.invalid')
  expect(JSON.stringify(answer)).not.toContain('sessionId')
})
test('nenhuma tupla divergente da coorte vira autorização', async () => {
  const f = fixture()
  const variations = [
    {
      ...f.request.scope,
      guardian: { ...f.request.scope.guardian, generationCreatedAt: '2026-01-02T00:00:00.123456Z' },
    },
    {
      ...f.request.scope,
      children: f.request.scope.children.map((child, index) =>
        index ? child : { ...child, generationCreatedAt: '2026-01-02T00:00:00.123456Z' },
      ),
    },
    {
      ...f.request.scope,
      children: f.request.scope.children.map((child, index) =>
        index ? child : { ...child, authorizationVersion: 4 },
      ),
    },
    {
      ...f.request.scope,
      children: f.request.scope.children.map((child, index) =>
        index ? child : { ...child, basis: 'legacy_private' as const },
      ),
    },
    {
      ...f.request.scope,
      children: f.request.scope.children.map((child, index) =>
        index
          ? child
          : { ...child, identity: { ...child.identity, creatorAccountSnapshotId: f.guardian } },
      ),
    },
  ]
  for (const scope of variations)
    expect((await f.service.authorize({ ...f.request, scope })).result).toEqual({ state: 'denied' })
})
test('indisponibilidade, hash divergente e resposta tardia não viram recusa ou conjunto vazio', async () => {
  const f = fixture(),
    original = f.repository.authorize
  f.repository.authorize = async (input) => ({
    ...(await original(input)),
    snapshotHash: '0'.repeat(64),
  })
  expect(await f.service.authorize(f.request).catch((error) => error)).toBeInstanceOf(
    ParentReportDeliveryUnavailableError,
  )
  f.repository.authorize = async (input) => {
    const answer = await original(input)
    f.setTime(Date.parse(f.request.window.validUntil))
    return answer
  }
  expect(await f.service.authorize(f.request).catch((error) => error)).toBeInstanceOf(
    ParentReportDeliveryUnavailableError,
  )
})
test('rota nova exige consumer próprio e token, sem alterar cache de outra rota', async () => {
  const f = fixture(),
    app = new Elysia()
      .onError(({ code, error, set }) => {
        const mapped = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = mapped.status
        return mapped.body
      })
      .use(parentReportGamesRoutes({ service: f.service, internalToken: 'private' }))
      .get('/public', () => ({ ok: true }))
  const send = (
    headers: Record<string, string> = {},
    body = JSON.stringify(f.request),
    search = '',
  ) =>
    app.handle(
      new Request(`http://auth${PARENT_REPORT_GAMES_AUTHORITY_PATH}${search}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': 'private',
          'x-consumer-id': 'hub-parent-report',
          ...headers,
        },
        body,
      }),
    )
  expect((await send()).status).toBe(200)
  const rejectedHeaders: Array<Record<string, string>> = [
    { 'x-consumer-id': 'members' },
    { 'x-internal-token': 'wrong' },
    { authorization: '' },
    { 'x-auth-user-id': f.guardian },
  ]
  for (const headers of rejectedHeaders) {
    const response = await send(headers)
    expect(response.status).toBe(401)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  expect((await send({}, undefined, '?ignored=1')).status).toBe(401)
  const malformed = await send({}, '{')
  expect(malformed.status).toBe(400)
  expect(malformed.headers.get('cache-control')).toBe('private, no-store')
  expect(
    (await app.handle(new Request('http://auth/public'))).headers.get('cache-control'),
  ).toBeNull()
})

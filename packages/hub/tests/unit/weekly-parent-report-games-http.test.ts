import { expect, test } from 'bun:test'
import {
  canonicalWeeklyParentReportGamesResponse,
  WEEKLY_PARENT_REPORT_GAMES_PATH,
  WeeklyParentReportGamesRequestSchema,
  WeeklyParentReportGamesResponseSchema,
} from '@sistemazero/core/hub-subject-report/weekly-parent'
import { createLogger } from '@sistemazero/core/logging'
import { canonicalHmacMessage, sha256Hex, signHmac } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { weeklyParentReportGamesFixture } from '../../../core/tests/fixtures/weekly-parent-report-games'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { setRawBody } from '../../src/interfaces/http/raw-body'
import { weeklyParentReportGamesRoutes } from '../../src/interfaces/http/routes/weekly-parent-report-games.routes'

function fixture() {
  const f = weeklyParentReportGamesFixture(),
    secret = 'dedicated-members-parent-reports-secret'
  let calls = 0
  const app = new Elysia()
    .onParse({ as: 'global' }, async ({ request, contentType }) => {
      if (contentType?.includes('application/json')) {
        const text = await request.text()
        setRawBody(request, text)
        return JSON.parse(text)
      }
    })
    .onError(({ code, error, set }) => {
      const mapped = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = mapped.status
      return mapped.body
    })
    .use(
      weeklyParentReportGamesRoutes({
        parentReportHmacSecret: secret,
        toleranceSeconds: 60,
        service: {
          async read(input) {
            calls++
            const request = WeeklyParentReportGamesRequestSchema.parse(input),
              result = request.scope.children.map((child) => ({
                subject: {
                  subjectKind: 'learner_profile' as const,
                  subjectId: child.identity.profileId,
                  creatorAccountSnapshotId: child.identity.creatorAccountSnapshotId,
                  subjectCreatedAt: child.generationCreatedAt,
                },
                kind: 'showcase' as const,
                legacyState: 'known' as const,
                items: [],
                nextCursor: null,
                hasMore: false,
              }))
            return WeeklyParentReportGamesResponseSchema.parse({
              request,
              result,
              checkedAt: request.window.checkedAt,
              validUntil: request.window.validUntil,
              snapshotHash: sha256Hex(
                canonicalWeeklyParentReportGamesResponse({ request, result }),
              ),
            })
          },
        },
      }),
    )
    .get('/public', () => ({ ok: true }))
  const send = (
    extra: Record<string, string> = {},
    options: {
      path?: string
      signPath?: string
      signSecret?: string
      body?: string
      signBody?: string
    } = {},
  ) => {
    const body = options.body ?? JSON.stringify(f.request),
      path = options.path ?? WEEKLY_PARENT_REPORT_GAMES_PATH,
      timestamp = Math.floor(Date.now() / 1000),
      signature = signHmac(
        options.signSecret ?? secret,
        canonicalHmacMessage({
          method: 'POST',
          path: options.signPath ?? path,
          body: options.signBody ?? body,
        }),
        timestamp,
      )
    return app.handle(
      new Request(`http://hub.test${path}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-consumer-id': 'members',
          'x-signature': `t=${timestamp},v1=${signature}`,
          ...extra,
        },
        body,
      }),
    )
  }
  return { ...f, send, app, calls: () => calls }
}
test('somente chave dedicada, path/corpo e consumer assinados entram; headers humanos recusados', async () => {
  const f = fixture()
  expect((await f.send()).status).toBe(200)
  const refusals: Array<
    [Record<string, string>, { signSecret?: string; signPath?: string; signBody?: string }]
  > = [
    [{}, { signSecret: 'global-webhook-secret' }],
    [{}, { signPath: '/hub/internal/subject-report' }],
    [{}, { signBody: '{}' }],
    [{ 'x-consumer-id': 'gateway' }, {}],
    [{ authorization: '' }, {}],
    [{ 'x-auth-user-id': f.guardian }, {}],
  ]
  for (const [extra, options] of refusals) {
    const response = await f.send(extra, options)
    expect(response.status).toBe(401)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  expect(f.calls()).toBe(1)
})
test('cache privado antecede parse; plugin não altera outra rota e caminho é exato', async () => {
  const f = fixture(),
    malformed = await f.send({}, { body: '{' })
  expect(malformed.status).toBe(400)
  expect(malformed.headers.get('cache-control')).toBe('private, no-store')
  expect(
    (await f.app.handle(new Request('http://hub.test/public'))).headers.get('cache-control'),
  ).toBeNull()
  expect((await f.send({}, { path: `${WEEKLY_PARENT_REPORT_GAMES_PATH}/` })).status).toBe(404)
  expect((await f.send({}, { path: `${WEEKLY_PARENT_REPORT_GAMES_PATH}?extra=1` })).status).toBe(
    401,
  )
  expect(f.calls()).toBe(0)
})

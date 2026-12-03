import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import {
  canonicalRankingCohortFacts,
  RANKING_COHORT_FACTS_PATH,
  RankingCohortFactsRequestSchema,
  RankingCohortFactsSchema,
} from '@sistemazero/core/ranking-cohort-facts'
import { sha256Hex } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { ReadRankingCohortFactsService } from '../src/application/internal/read-ranking-cohort-facts.service'
import type { RankingCohortFactsRepository } from '../src/domain/ports/ranking-cohort-facts.port'
import { RankingCohortFactsUnavailableError } from '../src/domain/profile/ranking-cohort-facts.errors'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { rankingCohortFactsRoutes } from '../src/interfaces/http/routes/ranking-cohort-facts.routes'

function fixture(token: string | undefined = 'private-ranking-token') {
  const request = RankingCohortFactsRequestSchema.parse({
    purpose: 'ranking_cohort_facts_v1',
    operationId: randomUUID(),
    targets: [
      {
        identity: { kind: 'adult_account', accountId: randomUUID() },
        generationCreatedAt: '2020-01-01T00:00:00.123456Z',
      },
    ],
    window: { checkedAt: '2026-12-03T12:00:00.000Z', validUntil: '2026-12-03T12:00:02.000Z' },
  })
  let calls = 0,
    unavailable = false
  const repository: RankingCohortFactsRepository = {
    async read(input) {
      calls++
      if (unavailable) throw new RankingCohortFactsUnavailableError()
      const records = input.targets.map((target) => ({
        target,
        result: { state: 'not_current' as const, reason: 'absent' as const },
      }))
      return RankingCohortFactsSchema.parse({
        source: 'auth-ranking-cohort-facts-v1',
        request: input,
        records,
        checkedAt: input.window.checkedAt,
        validUntil: input.window.validUntil,
        snapshotHash: sha256Hex(canonicalRankingCohortFacts({ request: input, records })),
      })
    },
  }
  const app = new Elysia()
    .onError(({ code, error, set }) => {
      const mapped = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = mapped.status
      return mapped.body
    })
    .use(
      rankingCohortFactsRoutes({
        service: new ReadRankingCohortFactsService(repository),
        internalToken: token,
      }),
    )
    .get('/public', () => 'public')
  const send = (
    headers: Record<string, string> = {},
    body = JSON.stringify(request),
    suffix = '',
  ) =>
    app.handle(
      new Request(`http://auth${RANKING_COHORT_FACTS_PATH}${suffix}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': 'private-ranking-token',
          'x-consumer-id': 'members',
          ...headers,
        },
        body,
      }),
    )
  return {
    request,
    app,
    send,
    calls: () => calls,
    fail: () => {
      unavailable = true
    },
  }
}
test('serviço/HTTP exclusivos observam eco completo sem aceitar principal ou propósito Pensa', async () => {
  const f = fixture(),
    response = await f.send()
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  const answer = RankingCohortFactsSchema.parse(await response.json())
  expect(answer.request).toEqual(f.request)
  expect(answer.snapshotHash).toBe(sha256Hex(canonicalRankingCohortFacts(answer)))
  expect(f.calls()).toBe(1)
  for (const extra of [
    { sessionId: randomUUID() },
    { purpose: 'pensa_participant_facts_v1' },
    { role: 'admin' },
    { target: f.request.targets[0] },
  ])
    expect((await f.send({}, JSON.stringify({ ...f.request, ...extra }))).status).toBe(400)
  expect(f.calls()).toBe(1)
})
test('token ausente/inválido, consumidor diferente e qualquer identidade humana são recusados', async () => {
  const f = fixture()
  const attempts: Array<Record<string, string>> = [
    { 'x-consumer-id': 'hub' },
    { 'x-consumer-id': 'pensa' },
    { 'x-internal-token': '' },
    { 'x-internal-token': 'other' },
    { authorization: '' },
    { authorization: 'Bearer private' },
    { 'x-auth-user-id': randomUUID() },
    { 'x-auth-profile-id': randomUUID() },
    { 'x-auth-session-id': randomUUID() },
  ]
  for (const headers of attempts) {
    const response = await f.send(headers)
    expect(response.status).toBe(401)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  expect((await f.send({}, undefined, '?alias=1')).status).toBe(401)
  expect((await fixture('').send()).status).toBe(401)
  expect(f.calls()).toBe(0)
})
test('cache é privado antes de parse, sem alterar rota pública ou aceitar alias', async () => {
  const f = fixture(),
    malformed = await f.send({}, '{'),
    alias = await f.send({}, undefined, '/')
  expect(malformed.status).toBe(400)
  expect(malformed.headers.get('cache-control')).toBe('private, no-store')
  expect(alias.status).toBe(404)
  expect(alias.headers.get('cache-control')).toBe('private, no-store')
  expect(
    (await f.app.handle(new Request('http://auth/public'))).headers.get('cache-control'),
  ).toBeNull()
  expect(f.calls()).toBe(0)
})
test('falha da fonte responde503 próprio, sem erro SQL nem conjunto vazio', async () => {
  const f = fixture()
  f.fail()
  const response = await f.send()
  expect(response.status).toBe(503)
  const body = await response.text()
  expect(body).toContain('RANKING_COHORT_FACTS_UNAVAILABLE')
  expect(body).not.toMatch(/records|query|params|select|cause/)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
})

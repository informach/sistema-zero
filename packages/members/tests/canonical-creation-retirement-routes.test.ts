/** A fronteira HTTP é real; só o serviço é dublê explícito, sem afirmar exclusão R2. */
import { expect, test } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { canonicalRetirementFixture } from '../../core/tests/canonical-retirement-fixture'
import { CanonicalRetirementConflictError } from '../src/domain/creations/canonical-retirement.errors'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { canonicalCreationRetirementRoutes } from '../src/interfaces/http/routes/canonical-creation-retirement.routes'

test('limpeza canônica exige token, consumer e intenção estrita, e não usa IDs genéricos de fila', async () => {
  const f = canonicalRetirementFixture(),
    calls: unknown[] = []
  const make = (token: string | undefined) =>
    new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const mapped = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = mapped.status
        return mapped.body
      })
      .use(
        canonicalCreationRetirementRoutes({
          internalToken: token,
          service: {
            claim: async () => {
              calls.push('claim')
              return f.job
            },
            confirm: async (input) => {
              calls.push(input)
              return f.receipt
            },
            fail: async () => {
              throw new CanonicalRetirementConflictError()
            },
          },
        }),
      )
  const app = make('secret'),
    headers = {
      'content-type': 'application/json',
      'x-internal-token': 'secret',
      'x-consumer-id': 'member-shell',
    }
  const request = (
    path = 'claim',
    body: unknown = { purpose: f.job.purpose },
    patch: Record<string, string> = {},
    handler = app,
  ) =>
    handler.handle(
      new Request(`http://members/members/internal/creation-retirements/${path}`, {
        method: 'POST',
        headers: { ...headers, ...patch },
        body: JSON.stringify(body),
      }),
    )
  expect((await request('claim', undefined, { 'x-internal-token': '' })).status).toBe(401)
  expect((await request('claim', undefined, { 'x-consumer-id': 'funnel' })).status).toBe(401)
  for (const key of [
    'authorization',
    'x-auth-user-id',
    'x-auth-account-id',
    'x-auth-user-role',
    'x-auth-impersonator-id',
  ])
    expect((await request('claim', undefined, { [key]: 'fake' })).status).toBe(401)
  expect((await request('claim', undefined, {}, make(undefined))).status).toBe(503)
  expect((await request('confirm', { jobId: f.job.jobId })).status).toBe(400)
  expect((await request('confirm', { job: { ...f.job, prefixes: ['creations/'] } })).status).toBe(
    400,
  )
  expect(calls).toHaveLength(0)
  const claim = await request()
  expect(claim.status).toBe(200)
  expect(claim.headers.get('cache-control')).toBe('private, no-store')
  expect(await claim.json()).toEqual({ job: f.job })
  const confirm = await request('confirm', { job: f.job })
  expect(confirm.status).toBe(200)
  expect(await confirm.json()).toEqual(f.receipt)
  expect((await request('fail', { job: f.job, reason: 'storage_unavailable' })).status).toBe(409)
})

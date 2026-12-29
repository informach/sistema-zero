import { afterEach, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { aiJson, fetchDouble, isAiCall } from './support/ai-service'

mock.module('server-only', () => ({}))
process.env.JWT_HS256_SECRET ??= 'test-jwt-secret-with-32-characters'
const secret = 'local-studio-reconciliation-test-only'
const env = await import('../src/lib/env')
const actualEnv = env.getEnv()
beforeEach(() =>
  spyOn(env, 'getEnv').mockReturnValue({ ...actualEnv, STUDIO_AI_RECONCILE_CRON_SECRET: secret }),
)
const { createStudioAiReconcileRoutes } = await import('../src/routes/studio-ai-reconcile')
afterEach(() => mock.restore())
const job = {
  actor: { accountId: crypto.randomUUID(), userId: crypto.randomUUID(), privileged: false },
  runId: crypto.randomUUID(),
  attempt: 1,
  claimId: crypto.randomUUID(),
  generationId: 'gen-reconcile',
  source: 'openrouter',
  apiKey: 'external-secret-test-only',
}
const request = (secret?: string) =>
  new Request('https://kids.test/api/internal/studio-ai/reconcile', {
    method: 'POST',
    headers: secret ? { Authorization: `Bearer ${secret}` } : {},
  })
function routes(jobs: unknown[], actions: unknown[] = []) {
  return createStudioAiReconcileRoutes({
    members: {
      studioBuilderCleanup: async () => ({ status: 200, body: { deleted: 2 } }),
      studioAiReconcile: async (action: { operation: string }) => {
        actions.push(action)
        return { status: 200, body: action.operation === 'claim' ? { jobs } : { ok: true } }
      },
      studioAiUsage: async (_actor: unknown, action: unknown) => {
        actions.push(action)
        return { status: 200, body: { ok: true } }
      },
    } as never,
  })
}
test('cron requires its own server credential and never exposes keys or account identifiers', async () => {
  const actions: unknown[] = []
  const { studioAiReconcileWorker } = routes([job], actions)
  const lookups: unknown[] = []
  const fetched = spyOn(globalThis, 'fetch').mockImplementation(
    fetchDouble(async (url, init = {}) => {
      // The lookup goes to the AI service; the guardian key travels only in the signed body.
      expect(isAiCall(url, '/ai/internal/generations/lookup')).toBe(true)
      expect(init.method).toBe('POST')
      expect(new Headers(init.headers).get('authorization')).toBeNull()
      lookups.push(JSON.parse(String(init.body)))
      return aiJson({
        found: true,
        generationId: job.generationId,
        costUsd: 0.000004,
        inputTokens: 12,
        outputTokens: 2,
      })
    }),
  )
  expect((await studioAiReconcileWorker.POST(request())).status).toBe(401)
  expect(actions).toHaveLength(0)
  const response = await studioAiReconcileWorker.POST(request(secret))
  const raw = await response.text()
  expect(JSON.parse(raw)).toEqual({ confirmed: 1, pending: 0, expiredBuilderJobs: 2 })
  expect(raw).not.toContain(job.apiKey)
  expect(raw).not.toContain(job.actor.accountId)
  expect(response.headers.get('Cache-Control')).toBe('no-store')
  expect(fetched).toHaveBeenCalledTimes(1)
  expect(lookups).toEqual([{ generationId: job.generationId, apiKey: job.apiKey }])
  expect(actions[1]).toMatchObject({
    operation: 'settle',
    settlement: {
      status: 'confirmed',
      actualMicroUsd: 4,
      generationId: job.generationId,
      promptTokens: 12,
      completionTokens: 2,
      attempt: 1,
    },
  })
  expect(actions[2]).toMatchObject({ operation: 'release', claimId: job.claimId })
})
test('platform generations are looked up without a guardian key', async () => {
  const lookups: unknown[] = []
  const { studioAiReconcileWorker } = routes([{ ...job, source: 'platform', apiKey: null }])
  spyOn(globalThis, 'fetch').mockImplementation(
    fetchDouble(async (_url, init = {}) => {
      lookups.push(JSON.parse(String(init.body)))
      return aiJson({
        found: true,
        generationId: job.generationId,
        costUsd: 0,
        inputTokens: null,
        outputTokens: null,
      })
    }),
  )
  expect(await (await studioAiReconcileWorker.POST(request(secret))).json()).toMatchObject({
    confirmed: 1,
    pending: 0,
  })
  expect(lookups).toEqual([{ generationId: job.generationId }])
})
test('unavailable generation is released for bounded backoff without confirming zero', async () => {
  for (const answer of [
    () => aiJson({ found: false }),
    // Found but without a known cost: never settle as zero.
    () =>
      aiJson({
        found: true,
        generationId: job.generationId,
        costUsd: null,
        inputTokens: 1,
        outputTokens: 1,
      }),
    // A different generation must not settle this attempt.
    () =>
      aiJson({
        found: true,
        generationId: 'gen-other',
        costUsd: 0.1,
        inputTokens: 1,
        outputTokens: 1,
      }),
    () => aiJson({ error: 'not found' }, 404),
    () => aiJson({ error: 'not configured' }, 503),
  ]) {
    let settlements = 0,
      releases = 0
    const { studioAiReconcileWorker } = createStudioAiReconcileRoutes({
      members: {
        studioBuilderCleanup: async () => ({ status: 200, body: { deleted: 0 } }),
        studioAiReconcile: async (action: { operation: string }) => {
          if (action.operation === 'release') releases++
          return {
            status: 200,
            body: action.operation === 'claim' ? { jobs: [job] } : { ok: true },
          }
        },
        studioAiUsage: async () => {
          settlements++
          return { status: 200, body: { ok: true } }
        },
      } as never,
    })
    const fetched = spyOn(globalThis, 'fetch').mockImplementation(fetchDouble(async () => answer()))
    expect(await (await studioAiReconcileWorker.POST(request(secret))).json()).toEqual({
      confirmed: 0,
      pending: 1,
      expiredBuilderJobs: 0,
    })
    expect(settlements).toBe(0)
    expect(releases).toBe(1)
    fetched.mockRestore()
  }
})

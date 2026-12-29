import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import type { StudioAiActor, StudioAiUsageAction } from '@sistemazero/core/ai-credits'
import { z } from 'zod'
import {
  aiAttempt,
  aiFailure,
  aiJson,
  aiRequestBody,
  aiSuccess,
  fetchDouble,
  isAiCall,
} from './support/ai-service'

mock.module('server-only', () => ({}))
process.env.JWT_HS256_SECRET ??= 'test-jwt-secret-with-32-characters'
const { createStudioAiTransport, edgeNeverRan, settlementFrom } = await import(
  '../src/server/studio-ai-transport'
)
const { completePensaJson } = await import('../src/server/pensa-llm')
afterEach(() => mock.restore())

const actor: StudioAiActor = {
  accountId: crypto.randomUUID(),
  userId: crypto.randomUUID(),
  privileged: false,
}
const request = {
  runId: crypto.randomUUID(),
  projectId: 'project',
  purpose: 'tutor' as const,
  model: 'ai:zappy',
  inputBytes: 10_000,
  maxOutputTokens: 100,
  maxAttempts: 3,
}
const body = {
  model: request.model,
  use: 'zappy' as const,
  messages: [{ role: 'user' as const, content: 'A private game question' }],
  temperature: 0.3,
  maxOutputTokens: 100,
  output: { type: 'json' as const, name: 'test', schema: {} },
}
const success = (text = '{"text":"ok"}') =>
  aiSuccess(text, { generationId: 'gen-ledger-test', costUsd: 0.000002 })
const pensaOptions = (transport: Parameters<typeof completePensaJson>[0]['transport']) => ({
  system: 'help',
  user: 'question',
  model: request.model,
  use: 'zappy' as const,
  schema: z.object({ text: z.string() }),
  jsonSchema: {},
  schemaName: 'test',
  maxTokens: 100,
  transport,
})
function execution(
  options: {
    source?: 'platform' | 'openrouter'
    signal?: AbortSignal
    action?: (action: StudioAiUsageAction) => unknown
  } = {},
) {
  const actions: StudioAiUsageAction[] = []
  const source = options.source ?? 'openrouter'
  const members = {
    studioAiUsage: async (_actor: StudioAiActor, action: StudioAiUsageAction) => {
      actions.push(action)
      const custom = options.action?.(action)
      if (custom) return custom
      return {
        status: 200,
        body:
          action.operation === 'dispatch'
            ? {
                dispatch: {
                  source,
                  apiKey: source === 'openrouter' ? 'adult-test-key-only-0000' : null,
                },
              }
            : { ok: true },
      }
    },
  }
  return {
    actions,
    ...createStudioAiTransport({
      members: members as never,
      actor,
      request,
      signal: options.signal,
      reservation: {
        allowed: true,
        source,
        priceCaps: { prompt: 1, completion: 4, request: 0 },
        credits: {} as never,
        expiresAt: new Date(Date.now() + 300_000).toISOString(),
      },
    }),
  }
}
describe('Studio provider accounting', () => {
  test('external key and reserved price caps go to the AI service; usage settles before parsing content', async () => {
    const calls: { url: string; init: RequestInit }[] = []
    spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble(async (url, init = {}) => {
        calls.push({ url: String(url), init })
        return aiJson(success())
      }),
    )
    const run = execution()
    const text = await run.transport(body, 1000)
    await run.finish()
    expect(calls).toHaveLength(1)
    expect(isAiCall(calls[0]?.url, '/ai/internal/complete')).toBe(true)
    const sent = aiRequestBody(calls[0]?.init)
    expect(sent).toMatchObject({
      use: 'zappy',
      messages: body.messages,
      output: body.output,
      maxOutputTokens: 100,
      temperature: 0.3,
      // Only the prompt/completion caps exist in the service contract.
      priceCaps: { prompt: 1, completion: 4 },
      // The family must never pay twice: no fallback after a possible charge.
      fallbackOnUncertain: false,
      credential: { provider: 'openrouter', apiKey: 'adult-test-key-only-0000' },
    })
    // O teto por requisição da reserva (0) vai junto: nenhum modelo cobrado por chamada.
    expect(sent.priceCaps).toEqual({ prompt: 1, completion: 4, request: 0 })
    // The operation label stays in the BFF; the service picks provider and model.
    expect(sent).not.toHaveProperty('model')
    expect(run.actions.map((a) => a.operation)).toEqual(['dispatch', 'settle', 'finish'])
    expect(run.actions[1]).toMatchObject({
      settlement: {
        attempt: 1,
        status: 'confirmed',
        actualMicroUsd: 2,
        generationId: 'gen-ledger-test',
        promptTokens: 10,
        completionTokens: 5,
        provider: 'openrouter',
        model: 'teste/modelo',
      },
    })
    expect(text).toBe('{"text":"ok"}')
    expect(text).not.toContain('adult-test-key')
  })
  test('platform source never sends a credential', async () => {
    const sent: ReturnType<typeof aiRequestBody>[] = []
    spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble(async (_url, init) => {
        sent.push(aiRequestBody(init))
        return aiJson(success())
      }),
    )
    const run = execution({ source: 'platform' })
    await run.transport(body, 1000)
    expect(sent).toHaveLength(1)
    expect(sent[0]).not.toHaveProperty('credential')
    expect(sent[0]?.priceCaps).toEqual({ prompt: 1, completion: 4, request: 0 })
  })
  test('bad model JSON is accounted, and its repair receives a second one-use permit', async () => {
    let fetched = 0
    spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble(async () => aiJson(success(++fetched === 1 ? '{broken' : '{"text":"fixed"}'))),
    )
    const run = execution()
    const result = await completePensaJson(pensaOptions(run.transport))
    expect(result.text).toBe('fixed')
    expect(run.actions.filter((a) => a.operation === 'dispatch').map((a) => a.attempt)).toEqual([
      1, 2,
    ])
    expect(run.actions.filter((a) => a.operation === 'settle')).toHaveLength(2)
  })
  test('failed or ambiguous dispatch never sends a provider request or retries dispatch', async () => {
    const fetched = spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble(async () => {
        throw new Error('must not fetch')
      }),
    )
    const run = execution({ action: () => ({ status: 503, body: null }) })
    const result = await Promise.allSettled([run.transport(body, 100)])
    expect(result[0]?.status).toBe('rejected')
    expect(fetched).not.toHaveBeenCalled()
    expect(run.actions).toHaveLength(1)
  })
  test('context beyond the reservation is refused before any dispatch or provider request', async () => {
    const fetched = spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble(async () => {
        throw new Error('must not fetch')
      }),
    )
    for (const changed of [
      { ...body, messages: [{ role: 'user' as const, content: 'x'.repeat(request.inputBytes) }] },
      { ...body, maxOutputTokens: request.maxOutputTokens + 1 },
      { ...body, model: 'ai:studio-builder' },
    ]) {
      const run = execution()
      await expect(run.transport(changed, 100)).rejects.toThrow('ultrapassou a reserva')
      expect(run.actions).toHaveLength(0)
    }
    expect(fetched).not.toHaveBeenCalled()
  })
  test('service failure without charge settles rejected, never retries and never leaks provider text', async () => {
    const fetched = spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble(async () =>
        aiJson(
          aiFailure('unavailable', {
            message: 'secret-provider-error',
            certainty: 'rejected',
            attempts: [
              aiAttempt({ outcome: 'failed', reason: 'quota', certainty: 'rejected', costUsd: 0 }),
            ],
          }),
        ),
      ),
    )
    const run = execution()
    const result = await Promise.allSettled([completePensaJson(pensaOptions(run.transport))])
    expect(result[0]?.status).toBe('rejected')
    expect(fetched).toHaveBeenCalledTimes(1)
    expect(run.actions.map((a) => a.operation)).toEqual(['dispatch', 'settle'])
    expect(run.actions[1]).toMatchObject({ settlement: { status: 'rejected' } })
    if (result[0]?.status === 'rejected')
      expect(result[0].reason.message).not.toContain('secret-provider-error')
  })
  test('service failure after a possible charge keeps the estimate as uncertain', async () => {
    spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble(async () =>
        aiJson(
          aiFailure('unavailable', {
            certainty: 'uncertain',
            attempts: [aiAttempt({ outcome: 'failed', reason: 'timeout', certainty: 'uncertain' })],
          }),
        ),
      ),
    )
    const run = execution()
    await expect(run.transport(body, 100)).rejects.toThrow('Provedor de IA indisponível')
    expect(run.actions[1]).toMatchObject({ settlement: { status: 'uncertain' } })
  })
  test('an edge answer that proves nothing ran settles rejected; 5xx keeps the estimate', async () => {
    const cases: Array<[number, Record<string, unknown>, 'rejected' | 'uncertain']> = [
      [402, { error: 'secret-edge-body' }, 'uncertain'],
      [403, { error: { code: 'HMAC_ROUTE_FORBIDDEN', message: 'secret-edge-body' } }, 'rejected'],
      [429, { error: { code: 'RATE_LIMITED', message: 'secret-edge-body' } }, 'rejected'],
      [503, { error: { code: 'CIRCUIT_OPEN', message: 'secret-edge-body' } }, 'rejected'],
      // A connection that dropped mid-call (deploy, crash) may already have reached a provider.
      [502, { error: { code: 'BAD_GATEWAY', message: 'secret-edge-body' } }, 'uncertain'],
      [500, { error: 'secret-edge-body' }, 'uncertain'],
      [503, { error: 'secret-edge-body' }, 'uncertain'],
    ]
    for (const [status, payload, settled] of cases) {
      const fetched = spyOn(globalThis, 'fetch').mockImplementation(
        fetchDouble(async () => aiJson(payload, status)),
      )
      const run = execution()
      const result = await Promise.allSettled([completePensaJson(pensaOptions(run.transport))])
      expect(result[0]?.status).toBe('rejected')
      expect(fetched).toHaveBeenCalledTimes(1)
      expect(run.actions[1]).toMatchObject({ settlement: { status: settled } })
      if (result[0]?.status === 'rejected') {
        expect(result[0].reason.message).not.toContain('secret-edge-body')
        expect(result[0].reason.status).toBe(502)
      }
      fetched.mockRestore()
    }
  })
  test('network failure retains uncertain cost and does not retry even with JSON repairs enabled', async () => {
    const fetched = spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble(async () => {
        throw new Error('network')
      }),
    )
    const run = execution()
    await Promise.allSettled([completePensaJson(pensaOptions(run.transport))])
    expect(fetched).toHaveBeenCalledTimes(1)
    expect(run.actions[1]).toMatchObject({ settlement: { status: 'uncertain' } })
  })
  test('abort while waiting cancels the socket and preserves uncertain accounting', async () => {
    const caller = new AbortController()
    let socketSignal: AbortSignal | null | undefined
    spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble(
        (_url, init) =>
          new Promise<Response>((_resolve, reject) => {
            socketSignal = init?.signal
            init?.signal?.addEventListener('abort', () =>
              reject(new DOMException('Aborted', 'AbortError')),
            )
            queueMicrotask(() => caller.abort())
          }),
      ),
    )
    const run = execution({ signal: caller.signal })
    const result = await Promise.allSettled([run.transport(body, 100)])
    expect(result[0]?.status).toBe('rejected')
    expect(socketSignal?.aborted).toBe(true)
    expect(run.actions[1]).toMatchObject({ settlement: { status: 'uncertain' } })
  })
  test('only the idempotent settlement is retried after a lost acknowledgement', async () => {
    let settlements = 0
    const fetched = spyOn(globalThis, 'fetch').mockImplementation(
      fetchDouble(async () => aiJson(success())),
    )
    const run = execution({
      action: (action) =>
        action.operation === 'settle' && ++settlements === 1
          ? { status: 503, body: null }
          : undefined,
    })
    await run.transport(body, 100)
    expect(fetched).toHaveBeenCalledTimes(1)
    expect(run.actions.map((a) => a.operation)).toEqual(['dispatch', 'settle', 'settle'])
  })
  test('settlement preserves zero, rejects invalid cost/id and never invents a confirmed cost', () => {
    expect(settlementFrom(aiSuccess('x', { costUsd: 0, generationId: null }))).toMatchObject({
      status: 'confirmed',
      actualMicroUsd: 0,
    })
    const unknownCost = settlementFrom(
      aiSuccess('x', { costUsd: null, generationId: 'https://secret' }),
    )
    expect(unknownCost.status).toBe('uncertain')
    expect(unknownCost.actualMicroUsd).toBeUndefined()
    expect(unknownCost.generationId).toBeUndefined()
    expect(settlementFrom(aiSuccess('x', { costUsd: Number.NaN })).actualMicroUsd).toBeUndefined()
    expect(settlementFrom(aiSuccess('x', { costUsd: 5000 })).status).toBe('uncertain')
    // Direct providers report an estimated cost and no OpenRouter generation id.
    expect(
      settlementFrom(
        aiSuccess('x', {
          provider: 'anthropic',
          model: 'claude-teste',
          costUsd: 0.000004,
          generationId: 'msg_123',
          inputTokens: 20,
          outputTokens: -1,
        }),
      ),
    ).toEqual({
      status: 'confirmed',
      actualMicroUsd: 4,
      promptTokens: 20,
      completionTokens: undefined,
      provider: 'anthropic',
      model: 'claude-teste',
    })
    // The service sends whole micro-dollars: the float round trip never adds one to the bill.
    expect(settlementFrom(aiSuccess('x', { costUsd: 0.000123 })).actualMicroUsd).toBe(123)
    expect(settlementFrom(aiSuccess('x', { costUsd: 0.000999 })).actualMicroUsd).toBe(999)
    // The service may know the cost and still be unsure it was the final charge.
    expect(settlementFrom(aiSuccess('x', { certainty: 'uncertain' }))).toMatchObject({
      status: 'uncertain',
      actualMicroUsd: 2,
    })
    expect(settlementFrom(aiFailure('unavailable', { certainty: 'uncertain' }))).toEqual({
      status: 'uncertain',
    })
    expect(settlementFrom(aiFailure('invalid_request'))).toEqual({ status: 'rejected' })
  })
})

describe('edgeNeverRan', () => {
  test('pedido recusado pelo próprio cliente antes de enviar conta como não cobrado', async () => {
    const { AiClientError } = await import('@sistemazero/ai-contracts/client')
    expect(edgeNeverRan(new AiClientError('Pedido de IA inválido', 'invalid_request'))).toBe(true)
    expect(edgeNeverRan(new AiClientError('Serviço de IA indisponível', 'unavailable'))).toBe(false)
    expect(edgeNeverRan(new AiClientError('IA recusado (502)', 'unavailable', 502))).toBe(false)
    expect(edgeNeverRan(new AiClientError('IA recusado (429)', 'unavailable', 429))).toBe(true)
  })
})

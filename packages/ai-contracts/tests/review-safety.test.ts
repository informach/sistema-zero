import { afterEach, expect, spyOn, test } from 'bun:test'
import { z } from 'zod'
import { aiStatusViewSchema, aiTranscribeRequestSchema } from '../src'
import {
  AiClientError,
  AiJsonError,
  type AiSender,
  completeJson,
  createAiClient,
  createGatewaySender,
} from '../src/client'

const attempt = {
  provider: 'openai' as const,
  model: 'gpt-4.1',
  outcome: 'completed' as const,
  reason: null,
  certainty: 'confirmed' as const,
  costUsd: 0.001,
  estimated: true,
  inputTokens: 10,
  outputTokens: 5,
  generationId: null,
  durationMs: 1,
}
const success = (text: string) => ({
  ok: true as const,
  text,
  provider: attempt.provider,
  model: attempt.model,
  generationId: null,
  inputTokens: 10,
  outputTokens: 5,
  costUsd: 0.001,
  certainty: 'confirmed' as const,
  attempts: [attempt],
})
const rejected = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
let restore: (() => void) | undefined
afterEach(() => {
  restore?.()
  restore = undefined
})

test('pre-aborted callers never dispatch and a late ignored abort never becomes a valid response', async () => {
  let calls = 0
  const controller = new AbortController()
  controller.abort()
  const sender = createGatewaySender({
    gatewayUrl: 'https://gateway.invalid',
    consumerId: 'member-shell',
    hmacSecret: 'synthetic-secret',
    fetchImpl: Object.assign(
      async () => {
        calls++
        return Response.json(success('private result'))
      },
      { preconnect() {} },
    ),
  })
  expect(
    await rejected(
      sender({
        method: 'POST',
        path: '/ai/internal/complete',
        body: {},
        timeoutMs: 1000,
        signal: controller.signal,
      }),
    ),
  ).toBeInstanceOf(Error)
  expect(calls).toBe(0)
  const late = new AbortController()
  const client = createAiClient(async () => {
    late.abort()
    return { status: 200, body: success('late private result') }
  })
  expect(
    await rejected(
      client.complete(
        { use: 'marketing', messages: [{ role: 'user', content: 'u' }], maxOutputTokens: 10 },
        late.signal,
      ),
    ),
  ).toBeInstanceOf(AiClientError)
})

test('o remetente normaliza motivos arbitrários de cancelamento sem despachar', async () => {
  for (const reason of ['cancelado', { operation: 'ended' }]) {
    const controller = new AbortController()
    controller.abort(reason)
    let calls = 0
    const sender = createGatewaySender({
      gatewayUrl: 'https://gateway.invalid',
      consumerId: 'member-shell',
      hmacSecret: 'synthetic-secret',
      fetchImpl: Object.assign(
        async () => {
          calls++
          return Response.json(success('late'))
        },
        { preconnect() {} },
      ),
    })
    expect(
      await rejected(
        sender({
          method: 'POST',
          path: '/ai/internal/complete',
          body: {},
          timeoutMs: 1000,
          signal: controller.signal,
        }),
      ),
    ).toBeInstanceOf(AiClientError)
    expect(calls).toBe(0)
  }
})

test('generation lookup is correlated to the exact generation and status proves every declared use', async () => {
  const client = createAiClient(async () => ({
    status: 200,
    body: { found: true, generationId: 'gen-other', costUsd: 1, inputTokens: 1, outputTokens: 1 },
  }))
  expect(await rejected(client.lookupGeneration({ generationId: 'gen-requested' }))).toBeInstanceOf(
    AiClientError,
  )
  expect(aiStatusViewSchema.safeParse({ uses: {} }).success).toBe(false)
})

test('a pinned reply or family-funded reply cannot silently come from another provider/model', async () => {
  const client = createAiClient(async () => ({ status: 200, body: success('raw text') }))
  const request = {
    use: 'helpdesk' as const,
    messages: [{ role: 'user' as const, content: 'u' }],
    maxOutputTokens: 100,
  }
  expect(
    await rejected(
      client.complete({ ...request, pin: { provider: 'openai', model: 'another-model' } }),
    ),
  ).toBeInstanceOf(AiClientError)
  expect(
    await rejected(
      client.complete({
        ...request,
        credential: { provider: 'openrouter', apiKey: 'synthetic-family-key-1234' },
      }),
    ),
  ).toBeInstanceOf(AiClientError)
  const raw = '  ```json\n{"title":"raw"}\n```  '
  expect(
    await createAiClient(async () => ({ status: 200, body: success(raw) })).complete(request),
  ).toMatchObject({ ok: true, text: raw })
})

test('JSON repair preserves funding, price ceiling, pin and uncertain-fallback policy', async () => {
  const bodies: unknown[] = []
  const input = {
    use: 'zappy' as const,
    system: 's',
    user: 'u',
    schema: z.object({ title: z.string() }),
    name: 'reply',
    maxOutputTokens: 100,
    credential: { provider: 'openrouter' as const, apiKey: 'family-key-synthetic-123456' },
    priceCaps: { prompt: 1, completion: 4, request: 0 },
    fallbackOnUncertain: false,
    pin: { provider: 'openrouter' as const, model: 'openai/gpt-4.1' },
  }
  const sender: AiSender = async ({ body }) => {
    bodies.push(body)
    const value = success(bodies.length === 1 ? 'invalid JSON' : '{"title":"ok"}')
    return {
      status: 200,
      body: {
        ...value,
        provider: 'openrouter',
        model: 'openai/gpt-4.1',
        attempts: [{ ...attempt, provider: 'openrouter', model: 'openai/gpt-4.1' }],
      },
    }
  }
  await completeJson(createAiClient(sender), input)
  for (const body of bodies)
    expect(body).toMatchObject({
      credential: input.credential,
      priceCaps: input.priceCaps,
      fallbackOnUncertain: false,
      pin: input.pin,
    })
})

test('JSON repair cannot renew the original total deadline; previous paid attempts remain in the error', async () => {
  let at = 10000,
    calls = 0
  const clock = spyOn(performance, 'now').mockImplementation(() => at)
  restore = () => clock.mockRestore()
  const client = createAiClient(async () => {
    calls++
    at += 7500
    return { status: 200, body: success('invalid JSON') }
  })
  const error = await rejected(
    completeJson(client, {
      use: 'marketing',
      system: 's',
      user: 'u',
      schema: z.object({ title: z.string() }),
      name: 'reply',
      maxOutputTokens: 100,
      timeoutMs: 8000,
    }),
  )
  expect(calls).toBe(1)
  expect(error).toBeInstanceOf(AiJsonError)
  expect(error instanceof AiJsonError ? error.attempts : []).toEqual([attempt])
})

test('audio rejects malformed base64 instead of silently decoding another payload', () => {
  for (const audioBase64 of ['%%%', 'a', 'AAAA=', 'data:audio/webm;base64,AAAA', 'AA A='])
    expect(aiTranscribeRequestSchema.safeParse({ audioBase64, format: 'webm' }).success).toBe(false)
  expect(aiTranscribeRequestSchema.safeParse({ audioBase64: 'AAE=', format: 'webm' }).success).toBe(
    true,
  )
})

test('an uncertain paid JSON reply cannot trigger another repair when uncertain fallback is disabled', async () => {
  let calls = 0
  const client = createAiClient(async () => {
    calls++
    const result = success('invalid JSON')
    return {
      status: 200,
      body: {
        ...result,
        certainty: 'uncertain',
        costUsd: null,
        attempts: [{ ...attempt, certainty: 'uncertain', costUsd: null }],
      },
    }
  })
  const error = await rejected(
    completeJson(client, {
      use: 'zappy',
      system: 's',
      user: 'u',
      schema: z.object({ title: z.string() }),
      name: 'reply',
      maxOutputTokens: 100,
      fallbackOnUncertain: false,
    }),
  )
  expect(calls).toBe(1)
  expect(error).toBeInstanceOf(AiJsonError)
})

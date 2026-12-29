import { describe, expect, test } from 'bun:test'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { z } from 'zod'
import {
  AI_PROVIDERS,
  AI_USES,
  type AiCompleteResult,
  type AiSettings,
  aiSettingsSchema,
} from '../src'
import {
  AiClientError,
  AiJsonError,
  type AiSender,
  completeJson,
  createAiClient,
  createGatewaySender,
  stripCodeFences,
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
  durationMs: 12,
}

function success(text: string): AiCompleteResult {
  return {
    ok: true,
    text,
    provider: 'openai',
    model: 'gpt-4.1',
    generationId: null,
    inputTokens: 10,
    outputTokens: 5,
    costUsd: 0.001,
    certainty: 'confirmed',
    attempts: [attempt],
  }
}

describe('createGatewaySender', () => {
  test('assina método, path e corpo como consumidor do gateway', async () => {
    const seen: { url: string; init: RequestInit }[] = []
    const fetchImpl = (async (url: string, init: RequestInit) => {
      seen.push({ url, init })
      return new Response(JSON.stringify({ ok: 1 }), { status: 200 })
    }) as unknown as typeof fetch
    const send = createGatewaySender({
      gatewayUrl: 'https://gw.test/',
      consumerId: 'helpdesk',
      hmacSecret: 'segredo-de-teste-123',
      fetchImpl,
      now: () => 1_700_000_000_000,
    })
    const res = await send({
      method: 'POST',
      path: '/ai/internal/complete',
      body: { a: 1 },
      timeoutMs: 1000,
    })
    expect(res).toEqual({ status: 200, body: { ok: 1 } })
    expect(seen[0]?.url).toBe('https://gw.test/ai/internal/complete')
    const headers = seen[0]?.init.headers as Record<string, string>
    expect(headers['x-consumer-id']).toBe('helpdesk')
    const expected = signHmac(
      'segredo-de-teste-123',
      canonicalHmacMessage({ method: 'POST', path: '/ai/internal/complete', body: '{"a":1}' }),
      1_700_000_000,
    )
    expect(headers['x-signature']).toBe(`t=1700000000,v1=${expected}`)
  })
})

describe('createAiClient', () => {
  test('404 da borda (sem rota /ai) vira "não configurado"; 503 e fora do contrato, indisponível', async () => {
    const circuit = createAiClient(async () => ({
      status: 503,
      body: { error: { code: 'CIRCUIT_OPEN', message: 'x' } },
    }))
    const open = await circuit
      .complete({
        use: 'marketing',
        messages: [{ role: 'user', content: 'oi' }],
        maxOutputTokens: 10,
      })
      .catch((e) => e)
    expect((open as AiClientError).kind).toBe('unavailable')
    expect((open as AiClientError).code).toBe('CIRCUIT_OPEN')

    const notConfigured = createAiClient(async () => ({ status: 404, body: null }))
    const err = await notConfigured
      .complete({
        use: 'marketing',
        messages: [{ role: 'user', content: 'oi' }],
        maxOutputTokens: 10,
      })
      .catch((e) => e)
    expect(err).toBeInstanceOf(AiClientError)
    expect((err as AiClientError).kind).toBe('not_configured')

    const broken = createAiClient(async () => ({ status: 200, body: { qualquer: true } }))
    const err2 = await broken
      .complete({
        use: 'marketing',
        messages: [{ role: 'user', content: 'oi' }],
        maxOutputTokens: 10,
      })
      .catch((e) => e)
    expect((err2 as AiClientError).kind).toBe('unavailable')
  })

  test('falha de rede vira indisponível', async () => {
    const client = createAiClient(async () => {
      throw new Error('ECONNREFUSED')
    })
    const err = await client.status().catch((e) => e)
    expect((err as AiClientError).kind).toBe('unavailable')
  })
})

describe('completeJson', () => {
  const schema = z.object({ titulo: z.string() })

  test('valida com o Zod e manda o JSON Schema gerado dele', async () => {
    const bodies: unknown[] = []
    const send: AiSender = async ({ body }) => {
      bodies.push(body)
      return { status: 200, body: success('```json\n{"titulo":"Olá"}\n```') }
    }
    const out = await completeJson(createAiClient(send), {
      use: 'marketing',
      system: 's',
      user: 'u',
      schema,
      name: 'legenda',
      maxOutputTokens: 100,
    })
    expect(out.value).toEqual({ titulo: 'Olá' })
    const sent = bodies[0] as { output: { type: string; schema: { properties: unknown } } }
    expect(sent.output.type).toBe('json')
    expect(sent.output.schema.properties).toEqual({ titulo: { type: 'string' } })
  })

  test('repara uma vez com aviso e junta as tentativas', async () => {
    const bodies: { messages: { role: string; content: string }[] }[] = []
    const replies = ['não é json', '{"titulo":"ok"}']
    const send: AiSender = async ({ body }) => {
      bodies.push(body as { messages: { role: string; content: string }[] })
      return { status: 200, body: success(replies[bodies.length - 1] ?? '') }
    }
    const out = await completeJson(createAiClient(send), {
      use: 'helpdesk',
      system: 's',
      user: 'u',
      schema,
      name: 'x',
      maxOutputTokens: 100,
    })
    expect(out.value.titulo).toBe('ok')
    expect(out.attempts).toHaveLength(2)
    expect(bodies[1]?.messages.at(-2)).toEqual({ role: 'assistant', content: 'não é json' })
  })

  test('desiste depois do reparo com invalid_output', async () => {
    const send: AiSender = async () => ({ status: 200, body: success('{"outro":1}') })
    const err = await completeJson(createAiClient(send), {
      use: 'helpdesk',
      system: 's',
      user: 'u',
      schema,
      name: 'x',
      maxOutputTokens: 100,
    }).catch((e) => e)
    expect(err).toBeInstanceOf(AiJsonError)
    expect((err as AiJsonError).kind).toBe('invalid_output')
    expect((err as AiJsonError).attempts).toHaveLength(2)
  })

  test('falha do serviço passa o tipo adiante', async () => {
    const send: AiSender = async () => ({
      status: 200,
      body: {
        ok: false,
        kind: 'unavailable',
        message: 'fora do ar',
        certainty: 'rejected',
        attempts: [],
      },
    })
    const err = await completeJson(createAiClient(send), {
      use: 'pensa',
      system: 's',
      user: 'u',
      schema,
      name: 'x',
      maxOutputTokens: 100,
    }).catch((e) => e)
    expect((err as AiJsonError).kind).toBe('unavailable')
  })
})

test('stripCodeFences', () => {
  expect(stripCodeFences('```json\n{"a":1}\n```')).toBe('{"a":1}')
  expect(stripCodeFences('  {"a":1} ')).toBe('{"a":1}')
})

describe('aiSettingsSchema', () => {
  const base = (): AiSettings => ({
    providers: Object.fromEntries(
      AI_PROVIDERS.map((p) => [p, { enabled: true, monthlyLimitUsd: null, creditResetDay: 1 }]),
    ) as AiSettings['providers'],
    defaultOrder: ['openai', 'anthropic', 'openrouter'],
    uses: Object.fromEntries(
      AI_USES.map((u) => [
        u,
        { order: null, models: { openai: null, anthropic: null, openrouter: null } },
      ]),
    ) as AiSettings['uses'],
    prices: { 'openai:gpt-4.1': { input: 2, output: 8 } },
  })

  test('aceita a configuração completa', () => {
    expect(aiSettingsSchema.safeParse(base()).success).toBe(true)
  })

  test('recusa fornecedor repetido na ordem e chave de preço inválida', () => {
    const repeated = base()
    repeated.defaultOrder = ['openai', 'openai']
    expect(aiSettingsSchema.safeParse(repeated).success).toBe(false)
    const badPrice = base()
    badPrice.prices = { 'google:gemini': { input: 1, output: 1 } }
    expect(aiSettingsSchema.safeParse(badPrice).success).toBe(false)
  })
})

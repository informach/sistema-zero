import { describe, expect, test } from 'bun:test'
import {
  AiSdkProviderGateway,
  strictCompatible,
} from '../src/infrastructure/providers/ai-sdk-gateway'

type Seen = { url: string; init: RequestInit; body: unknown }

function fakeFetch(respond: (url: string, init: RequestInit) => Response | Promise<Response>) {
  const seen: Seen[] = []
  const impl = (async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = String(input instanceof Request ? input.url : input)
    let body: unknown = init.body
    if (typeof init.body === 'string') {
      try {
        body = JSON.parse(init.body)
      } catch {
        body = init.body
      }
    }
    seen.push({ url, init, body })
    return respond(url, init)
  }) as unknown as typeof fetch
  return { impl, seen }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const chatCompletion = (extra: Record<string, unknown> = {}) => ({
  id: 'chatcmpl-1',
  object: 'chat.completion',
  created: 1,
  model: 'gpt-4.1',
  choices: [
    { index: 0, message: { role: 'assistant', content: '{"titulo":"oi"}' }, finish_reason: 'stop' },
  ],
  usage: { prompt_tokens: 120, completion_tokens: 30, total_tokens: 150 },
  ...extra,
})

const baseCall = {
  messages: [
    { role: 'system' as const, content: 'Responda em JSON.' },
    { role: 'user' as const, content: 'Título?' },
  ],
  maxOutputTokens: 200,
  temperature: 0.3,
}

describe('OpenAI direto', () => {
  test('Chat Completions com JSON Schema e uso de tokens', async () => {
    const { impl, seen } = fakeFetch(() => json(chatCompletion()))
    const gateway = new AiSdkProviderGateway({ fetchImpl: impl })
    const out = await gateway.generate({
      ...baseCall,
      provider: 'openai',
      model: 'gpt-4.1',
      apiKey: 'sk-openai',
      output: {
        type: 'json',
        name: 'titulo',
        schema: { type: 'object', properties: { titulo: { type: 'string' } } },
      },
      signal: new AbortController().signal,
    })
    expect(out).toEqual({
      kind: 'ok',
      text: '{"titulo":"oi"}',
      inputTokens: 120,
      outputTokens: 30,
      reportedCostUsd: null,
      generationId: null,
    })
    expect(seen[0]?.url).toBe('https://api.openai.com/v1/chat/completions')
    const body = seen[0]?.body as {
      model: string
      max_tokens?: number
      max_completion_tokens?: number
      response_format: { type: string; json_schema: { name: string } }
      messages: { role: string }[]
    }
    expect(body.model).toBe('gpt-4.1')
    expect(body.response_format.type).toBe('json_schema')
    expect(body.response_format.json_schema.name).toBe('titulo')
    expect(body.messages[0]?.role).toBe('system')
    expect((seen[0]?.init.headers as Record<string, string>).authorization).toBe('Bearer sk-openai')
  })

  test('429 insufficient_quota = sem crédito', async () => {
    const { impl } = fakeFetch(() =>
      json(
        {
          error: {
            message: 'You exceeded your current quota',
            type: 'insufficient_quota',
            code: 'insufficient_quota',
          },
        },
        429,
      ),
    )
    const out = await new AiSdkProviderGateway({ fetchImpl: impl }).generate({
      ...baseCall,
      provider: 'openai',
      model: 'gpt-4.1',
      apiKey: 'k',
      output: { type: 'text' },
      signal: new AbortController().signal,
    })
    expect(out).toMatchObject({
      kind: 'error',
      reason: 'quota',
      certainty: 'rejected',
      status: 429,
    })
  })

  test('429 comum = limite de taxa; 503 = indisponível; 400 = pedido inválido', async () => {
    for (const [status, body, reason] of [
      [429, { error: { message: 'Rate limit reached', type: 'requests' } }, 'rate_limit'],
      [503, { error: { message: 'overloaded' } }, 'unavailable'],
      [400, { error: { message: 'bad param', type: 'invalid_request_error' } }, 'invalid_request'],
      [401, { error: { message: 'bad key' } }, 'auth'],
    ] as const) {
      const { impl } = fakeFetch(() => json(body, status))
      const out = await new AiSdkProviderGateway({ fetchImpl: impl }).generate({
        ...baseCall,
        provider: 'openai',
        model: 'gpt-4.1',
        apiKey: 'k',
        output: { type: 'text' },
        signal: new AbortController().signal,
      })
      expect(out).toMatchObject({ kind: 'error', reason, certainty: 'rejected' })
    }
  })

  test('sem conexão = recusado (nada cobrado); tempo esgotado = incerto', async () => {
    const refused = fakeFetch(() => {
      throw new TypeError('fetch failed', {
        cause: Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' }),
      })
    })
    const r1 = await new AiSdkProviderGateway({ fetchImpl: refused.impl }).generate({
      ...baseCall,
      provider: 'openai',
      model: 'gpt-4.1',
      apiKey: 'k',
      output: { type: 'text' },
      signal: new AbortController().signal,
    })
    expect(r1).toMatchObject({ kind: 'error', reason: 'unavailable', certainty: 'rejected' })

    const controller = new AbortController()
    const hanging = fakeFetch(
      (_url, init) =>
        new Promise<Response>((_, reject) => {
          init.signal?.addEventListener('abort', () =>
            reject(Object.assign(new Error('aborted'), { name: 'AbortError' })),
          )
        }),
    )
    setTimeout(() => controller.abort(), 20)
    const r2 = await new AiSdkProviderGateway({ fetchImpl: hanging.impl }).generate({
      ...baseCall,
      provider: 'openai',
      model: 'gpt-4.1',
      apiKey: 'k',
      output: { type: 'text' },
      signal: controller.signal,
    })
    expect(r2).toMatchObject({ kind: 'error', reason: 'timeout', certainty: 'uncertain' })
  })
})

describe('JSON estrito só quando o formato permite', () => {
  test('objeto fechado com tudo obrigatório = estrito; campo opcional = sem estrito', async () => {
    const closed = {
      type: 'object',
      properties: {
        a: { type: 'string' },
        b: {
          type: 'array',
          items: {
            type: 'object',
            properties: { c: { type: 'number' } },
            required: ['c'],
            additionalProperties: false,
          },
        },
      },
      required: ['a', 'b'],
      additionalProperties: false,
    }
    const optional = { ...closed, required: ['a'] }
    for (const [schema, strict] of [
      [closed, true],
      [optional, false],
    ] as const) {
      const { impl, seen } = fakeFetch(() => json(chatCompletion()))
      await new AiSdkProviderGateway({ fetchImpl: impl }).generate({
        ...baseCall,
        provider: 'openai',
        model: 'gpt-4.1',
        apiKey: 'k',
        output: { type: 'json', name: 'x', schema },
        signal: new AbortController().signal,
      })
      const body = seen[0]?.body as { response_format: { json_schema: { strict: boolean } } }
      expect(body.response_format.json_schema.strict).toBe(strict)
    }
  })
})

describe('cobrança incerta e pausas indevidas (revisão)', () => {
  const call = (provider: 'openai' | 'openrouter') => ({
    ...baseCall,
    provider,
    model: provider === 'openai' ? 'gpt-4.1' : 'openai/gpt-4.1',
    apiKey: 'k',
    output: { type: 'text' as const },
    signal: new AbortController().signal,
  })

  test('200 com corpo cortado = incerto (o fornecedor gerou)', async () => {
    const { impl } = fakeFetch(
      () =>
        new Response('{"id":"chatcmpl-1","choices":[{"mess', {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    )
    const out = await new AiSdkProviderGateway({ fetchImpl: impl }).generate(call('openai'))
    expect(out).toMatchObject({ kind: 'error', certainty: 'uncertain' })
  })

  test('conexão que caiu depois de enviar (ECONNRESET) = incerto', async () => {
    const { impl } = fakeFetch(() => {
      throw new TypeError('fetch failed', {
        cause: Object.assign(new Error('socket hang up'), { code: 'ECONNRESET' }),
      })
    })
    const out = await new AiSdkProviderGateway({ fetchImpl: impl }).generate(call('openai'))
    expect(out).toMatchObject({ kind: 'error', reason: 'unavailable', certainty: 'uncertain' })
  })

  test('403 de moderação do OpenRouter = pedido recusado (não pausa por chave)', async () => {
    const { impl } = fakeFetch(() =>
      json(
        {
          error: { code: 403, message: 'Input was flagged', metadata: { reasons: ['moderation'] } },
        },
        403,
      ),
    )
    const out = await new AiSdkProviderGateway({ fetchImpl: impl }).generate(call('openrouter'))
    expect(out).toMatchObject({ kind: 'error', reason: 'invalid_request', certainty: 'rejected' })
  })

  test('429 com a palavra quota de um upstream é limite de taxa, não falta de crédito', async () => {
    const { impl } = fakeFetch(() =>
      json({ error: { message: 'Resource has been exhausted (e.g. check quota).' } }, 429),
    )
    const out = await new AiSdkProviderGateway({ fetchImpl: impl }).generate(call('openrouter'))
    expect(out).toMatchObject({ kind: 'error', reason: 'rate_limit' })
  })

  test('o teto de preço do Estúdio leva request 0 ao OpenRouter', async () => {
    const { impl, seen } = fakeFetch(() => json(chatCompletion({ id: 'gen-1' })))
    await new AiSdkProviderGateway({ fetchImpl: impl }).generate({
      ...call('openrouter'),
      priceCaps: { prompt: 1, completion: 4, request: 0 },
    })
    expect((seen[0]?.body as { provider: { max_price: unknown } }).provider.max_price).toEqual({
      prompt: 1,
      completion: 4,
      request: 0,
    })
  })
})

describe('Anthropic direto', () => {
  test('Messages API com instruções e uso de tokens', async () => {
    const { impl, seen } = fakeFetch(() =>
      json({
        id: 'msg_1',
        type: 'message',
        role: 'assistant',
        model: 'claude-haiku-4-5',
        content: [{ type: 'text', text: 'Olá!' }],
        stop_reason: 'end_turn',
        usage: { input_tokens: 40, output_tokens: 8 },
      }),
    )
    const out = await new AiSdkProviderGateway({ fetchImpl: impl }).generate({
      ...baseCall,
      provider: 'anthropic',
      model: 'claude-haiku-4-5',
      apiKey: 'sk-ant',
      output: { type: 'text' },
      signal: new AbortController().signal,
    })
    expect(out).toMatchObject({ kind: 'ok', text: 'Olá!', inputTokens: 40, outputTokens: 8 })
    expect(seen[0]?.url).toBe('https://api.anthropic.com/v1/messages')
    const body = seen[0]?.body as { system: unknown; max_tokens: number; messages: unknown[] }
    expect(JSON.stringify(body.system)).toContain('Responda em JSON.')
    expect(body.max_tokens).toBe(200)
    expect((seen[0]?.init.headers as Record<string, string>)['x-api-key']).toBe('sk-ant')
  })

  test('"credit balance is too low" = sem crédito', async () => {
    const { impl } = fakeFetch(() =>
      json(
        {
          type: 'error',
          error: {
            type: 'invalid_request_error',
            message: 'Your credit balance is too low to access the Anthropic API.',
          },
        },
        400,
      ),
    )
    const out = await new AiSdkProviderGateway({ fetchImpl: impl }).generate({
      ...baseCall,
      provider: 'anthropic',
      model: 'claude-haiku-4-5',
      apiKey: 'k',
      output: { type: 'text' },
      signal: new AbortController().signal,
    })
    expect(out).toMatchObject({ kind: 'error', reason: 'quota' })
  })
})

describe('OpenRouter', () => {
  test('custo da resposta, id gen- e as mesmas opções de antes', async () => {
    const { impl, seen } = fakeFetch(() =>
      json(
        chatCompletion({
          id: 'gen-1700-abc',
          model: 'openai/gpt-4.1',
          provider: 'OpenAI',
          usage: { prompt_tokens: 120, completion_tokens: 30, total_tokens: 150, cost: 0.00048 },
        }),
      ),
    )
    const out = await new AiSdkProviderGateway({
      fetchImpl: impl,
      openRouterReferer: 'https://sistemazero.com.br',
    }).generate({
      ...baseCall,
      provider: 'openrouter',
      model: 'openai/gpt-4.1',
      apiKey: 'sk-or',
      output: { type: 'text' },
      priceCaps: { prompt: 1, completion: 4 },
      signal: new AbortController().signal,
    })
    expect(out).toMatchObject({
      kind: 'ok',
      reportedCostUsd: 0.00048,
      generationId: 'gen-1700-abc',
      inputTokens: 120,
    })
    expect(seen[0]?.url).toBe('https://openrouter.ai/api/v1/chat/completions')
    const body = seen[0]?.body as {
      usage: { include: boolean }
      provider: { require_parameters: boolean; max_price: unknown }
    }
    expect(body.usage).toEqual({ include: true })
    expect(body.provider).toEqual({
      require_parameters: true,
      max_price: { prompt: 1, completion: 4 },
    })
    const headers = seen[0]?.init.headers as Record<string, string>
    expect(headers['x-openrouter-title'] ?? headers['X-OpenRouter-Title']).toBe('Sistema Zero')
    expect(headers['http-referer'] ?? headers['HTTP-Referer']).toBe('https://sistemazero.com.br')
  })

  test('402 = sem crédito', async () => {
    const { impl } = fakeFetch(() =>
      json({ error: { message: 'Insufficient credits', code: 402 } }, 402),
    )
    const out = await new AiSdkProviderGateway({ fetchImpl: impl }).generate({
      ...baseCall,
      provider: 'openrouter',
      model: 'openai/gpt-4.1',
      apiKey: 'k',
      output: { type: 'text' },
      signal: new AbortController().signal,
    })
    expect(out).toMatchObject({ kind: 'error', reason: 'quota' })
  })

  test('consulta da geração (conferência do Estúdio)', async () => {
    const { impl, seen } = fakeFetch(() =>
      json({
        data: {
          id: 'gen-1',
          total_cost: 0.0021,
          native_tokens_prompt: 900,
          native_tokens_completion: 100,
        },
      }),
    )
    const gateway = new AiSdkProviderGateway({ fetchImpl: impl })
    expect(await gateway.lookupGeneration('gen-1', 'sk-or')).toEqual({
      found: true,
      generationId: 'gen-1',
      costUsd: 0.0021,
      inputTokens: 900,
      outputTokens: 100,
    })
    expect(seen[0]?.url).toBe('https://openrouter.ai/api/v1/generation?id=gen-1')
    const other = fakeFetch(() => json({ data: { id: 'gen-2', total_cost: 1 } }))
    expect(
      await new AiSdkProviderGateway({ fetchImpl: other.impl }).lookupGeneration('gen-1', 'k'),
    ).toEqual({
      found: false,
    })
  })

  test('transcrição pelo OpenRouter com as regras de antes', async () => {
    const { impl, seen } = fakeFetch(() => json({ text: 'olá zappy' }))
    const out = await new AiSdkProviderGateway({ fetchImpl: impl }).transcribe({
      provider: 'openrouter',
      model: 'openai/gpt-transcribe',
      apiKey: 'sk-or',
      audio: new Uint8Array([1, 2, 3]),
      format: 'webm',
      language: 'pt',
      prompt: 'Aula do Zappy',
      keywords: ['Zappy'],
      signal: new AbortController().signal,
    })
    expect(out).toEqual({
      kind: 'ok',
      text: 'olá zappy',
      durationSeconds: null,
      reportedCostUsd: null,
    })
    const body = seen[0]?.body as Record<string, unknown>
    expect(body).toEqual({
      model: 'openai/gpt-transcribe',
      input_audio: { data: 'AQID', format: 'webm' },
      language: 'pt',
      temperature: 0,
      provider: {
        data_collection: 'deny',
        options: { openai: { prompt: 'Aula do Zappy', keywords: ['Zappy'] } },
      },
    })
  })
})

describe('OpenAI transcrição direta', () => {
  test('envia o áudio com idioma, prompt e palavras-chave', async () => {
    const { impl, seen } = fakeFetch(() => json({ text: 'olá', duration: 4.2 }))
    const out = await new AiSdkProviderGateway({ fetchImpl: impl }).transcribe({
      provider: 'openai',
      model: 'gpt-4o-mini-transcribe',
      apiKey: 'sk-openai',
      audio: new Uint8Array([1, 2, 3]),
      format: 'webm',
      language: 'pt',
      prompt: 'Aula do Zappy',
      keywords: ['Zappy'],
      signal: new AbortController().signal,
    })
    expect(out.kind).toBe('ok')
    if (out.kind !== 'ok') return
    expect(out.text).toBe('olá')
    expect(seen[0]?.url).toBe('https://api.openai.com/v1/audio/transcriptions')
    const form = seen[0]?.init.body as FormData
    expect(form.get('model')).toBe('gpt-4o-mini-transcribe')
    expect(form.get('language')).toBe('pt')
    expect(form.get('prompt')).toBe('Aula do Zappy')
  })

  test('gpt-transcribe recebe o idioma em languages[]', async () => {
    const { impl, seen } = fakeFetch(() => json({ text: 'olá' }))
    const out = await new AiSdkProviderGateway({ fetchImpl: impl }).transcribe({
      provider: 'openai',
      model: 'gpt-transcribe',
      apiKey: 'sk-openai',
      audio: new Uint8Array([1, 2, 3]),
      format: 'webm',
      language: 'pt',
      keywords: ['Zappy'],
      signal: new AbortController().signal,
    })
    expect(out.kind).toBe('ok')
    const form = seen[0]?.init.body as FormData
    expect(form.getAll('languages[]')).toEqual(['pt'])
    expect(form.get('language')).toBeNull()
  })
})

describe('provider review: audio rejection, uncertainty and factual cost', () => {
  const audio = (signal = new AbortController().signal) => ({
    provider: 'openrouter' as const,
    model: 'openai/gpt-transcribe',
    apiKey: 'synthetic-not-a-key',
    audio: new Uint8Array([1, 2, 3]),
    format: 'webm',
    language: 'pt',
    signal,
  })
  for (const status of [400, 413, 422]) {
    test(`audio HTTP${status} refuses invalid input without authorizing fallback`, async () => {
      const { impl, seen } = fakeFetch(() => json({ error: { message: 'invalid input' } }, status))
      const result = await new AiSdkProviderGateway({ fetchImpl: impl }).transcribe(audio())
      expect(result).toEqual({
        kind: 'error',
        reason: 'invalid_request',
        certainty: 'rejected',
        status,
      })
      expect(seen).toHaveLength(1)
    })
  }
  test('an audio connection lost after dispatch retains uncertain cost', async () => {
    const { impl } = fakeFetch(() => {
      throw Object.assign(new TypeError('fetch failed'), {
        cause: Object.assign(new Error('reset'), { code: 'ECONNRESET' }),
      })
    })
    expect(await new AiSdkProviderGateway({ fetchImpl: impl }).transcribe(audio())).toEqual({
      kind: 'error',
      reason: 'unavailable',
      certainty: 'uncertain',
    })
  })
  test('known pre-connect audio failure is rejected, while pre-aborted calls never dispatch', async () => {
    const { impl } = fakeFetch(() => {
      throw Object.assign(new Error('refused'), { code: 'ECONNREFUSED' })
    })
    expect(await new AiSdkProviderGateway({ fetchImpl: impl }).transcribe(audio())).toMatchObject({
      certainty: 'rejected',
    })
    const { impl: abortedFetch, seen } = fakeFetch(() => json({ text: 'must not run' }))
    const controller = new AbortController()
    controller.abort()
    expect(
      await new AiSdkProviderGateway({ fetchImpl: abortedFetch }).transcribe(
        audio(controller.signal),
      ),
    ).toMatchObject({ certainty: 'rejected' })
    expect(seen).toHaveLength(0)
  })
  test('a reported generation cost above1000USD remains factual rather than becoming null', async () => {
    const { impl } = fakeFetch(() =>
      json(
        chatCompletion({
          id: 'gen-owned-cost',
          usage: {
            prompt_tokens: 120,
            completion_tokens: 30,
            total_tokens: 150,
            cost: 1000.000001,
          },
        }),
      ),
    )
    expect(
      await new AiSdkProviderGateway({ fetchImpl: impl }).generate({
        ...baseCall,
        provider: 'openrouter',
        model: 'openai/gpt-4.1',
        apiKey: 'synthetic',
        output: { type: 'text' },
        signal: new AbortController().signal,
      }),
    ).toMatchObject({ kind: 'ok', reportedCostUsd: 1000.000001 })
    const { impl: lookup } = fakeFetch(() =>
      json({
        data: {
          id: 'gen-owned-cost',
          total_cost: 1000.000001,
          native_tokens_prompt: 120,
          native_tokens_completion: 30,
        },
      }),
    )
    expect(
      await new AiSdkProviderGateway({ fetchImpl: lookup }).lookupGeneration(
        'gen-owned-cost',
        'synthetic',
      ),
    ).toMatchObject({ found: true, costUsd: 1000.000001 })
  })
})

test('deep uninspected JSON schema never claims strict compatibility', async () => {
  let schema: Record<string, unknown> = {
    type: 'object',
    properties: { optional: { type: 'string' } },
    required: [],
    additionalProperties: false,
  }
  for (let i = 0; i < 40; i++) schema = { type: 'array', items: schema }
  expect(strictCompatible(schema)).toBe(false)
  const { impl, seen } = fakeFetch(() => json(chatCompletion()))
  expect(
    await new AiSdkProviderGateway({ fetchImpl: impl }).generate({
      ...baseCall,
      provider: 'openai',
      model: 'gpt-4.1',
      apiKey: 'synthetic',
      output: { type: 'json', name: 'deep', schema },
      signal: new AbortController().signal,
    }),
  ).toMatchObject({ kind: 'ok' })
  expect(
    (seen[0]?.body as { response_format: { json_schema: { strict: boolean } } }).response_format
      .json_schema.strict,
  ).toBe(false)
})

test('OpenRouter audio preserves documented usage.seconds and factual usage.cost', async () => {
  for (const cost of [0, 0.000508, 1000.000001]) {
    const { impl } = fakeFetch(() => json({ text: 'QA', usage: { seconds: 9.2, cost } }))
    const result = await new AiSdkProviderGateway({ fetchImpl: impl }).transcribe({
      provider: 'openrouter',
      model: 'openai/gpt-transcribe',
      apiKey: 'synthetic',
      audio: new Uint8Array([1, 2, 3]),
      format: 'webm',
      language: 'pt',
      signal: new AbortController().signal,
    })
    expect(result).toMatchObject({
      kind: 'ok',
      text: 'QA',
      durationSeconds: 9.2,
      reportedCostUsd: cost,
    })
  }
})

test('OpenRouter audio never invents usage from invalid values or compressed bytes', async () => {
  for (const value of [null, -1, '9.2', 1e30]) {
    const { impl } = fakeFetch(() => json({ text: 'QA', usage: { seconds: value, cost: value } }))
    const result = await new AiSdkProviderGateway({ fetchImpl: impl }).transcribe({
      provider: 'openrouter',
      model: 'openai/gpt-transcribe',
      apiKey: 'synthetic',
      audio: new Uint8Array(16000),
      format: 'webm',
      language: 'pt',
      signal: new AbortController().signal,
    })
    expect(result).toMatchObject({ kind: 'ok', durationSeconds: null, reportedCostUsd: null })
  }
})

test('direct audio discards invalid provider duration while retaining the transcript', async () => {
  for (const duration of [-1, 1e30]) {
    const { impl } = fakeFetch(() => json({ text: 'QA', duration }))
    const result = await new AiSdkProviderGateway({ fetchImpl: impl }).transcribe({
      provider: 'openai',
      model: 'gpt-4o-mini-transcribe',
      apiKey: 'synthetic',
      audio: new Uint8Array([1, 2, 3]),
      format: 'webm',
      language: 'pt',
      signal: new AbortController().signal,
    })
    expect(result).toMatchObject({ kind: 'ok', text: 'QA', durationSeconds: null })
  }
})

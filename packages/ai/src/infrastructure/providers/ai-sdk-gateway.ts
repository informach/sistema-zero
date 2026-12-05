import { createAnthropic } from '@ai-sdk/anthropic'
import { createOpenAI } from '@ai-sdk/openai'
import { createOpenRouter } from '@openrouter/ai-sdk-provider'
import type { AiMessage, AiOutput } from '@sistemazero/ai-contracts'
import {
  APICallError,
  generateText,
  InvalidArgumentError,
  InvalidPromptError,
  type LanguageModel,
  type ModelMessage,
  type OutputInterface,
  transcribe,
  UnsupportedFunctionalityError,
} from 'ai'
import type {
  GenerationLookup,
  ProviderFailure,
  ProviderGateway,
  ProviderTextCall,
  ProviderTextOutcome,
  ProviderTranscribeCall,
  ProviderTranscribeOutcome,
} from '../../domain/ports'

const OPENROUTER_BASE = 'https://openrouter.ai/api/v1'
const OPENROUTER_TITLE = 'Sistema Zero'

export interface AiSdkGatewayOptions {
  /** `fetch` injetável (os testes simulam os fornecedores sem rede). */
  fetchImpl?: typeof fetch
  openRouterReferer?: string
}

/** Lê um trecho curto do corpo de erro só para CLASSIFICAR (nunca vai para log ou resposta). */
function bodyHint(error: APICallError): string {
  return (error.responseBody ?? '').slice(0, 2_000).toLowerCase()
}

function isAbort(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  if (error.name === 'AbortError' || error.name === 'TimeoutError') return true
  const cause = (error as { cause?: unknown }).cause
  return cause instanceof Error && (cause.name === 'AbortError' || cause.name === 'TimeoutError')
}

const CONNECTION_CODES = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'EAI_AGAIN',
  'ConnectionRefused',
  'FailedToOpenSocket',
  'UND_ERR_CONNECT_TIMEOUT',
])

/** Falha antes de conectar (o pedido nem saiu): nada foi cobrado. */
function connectionFailure(error: unknown): boolean {
  for (let e: unknown = error, depth = 0; e && depth < 4; depth++) {
    const code = (e as { code?: unknown }).code
    if (typeof code === 'string' && CONNECTION_CODES.has(code)) return true
    e = (e as { cause?: unknown }).cause
  }
  return false
}

/**
 * Traduz o erro do fornecedor no motivo da falha e na certeza da cobrança.
 * Erro HTTP = o fornecedor não gerou nada (não cobra). Tempo esgotado depois de enviar = incerto.
 */
export function classifyProviderError(error: unknown, signal?: AbortSignal): ProviderFailure {
  if (signal?.aborted || isAbort(error))
    return { kind: 'error', reason: 'timeout', certainty: 'uncertain' }
  if (APICallError.isInstance(error)) {
    const status = error.statusCode
    if (status === undefined)
      // Sem resposta: só é "nada cobrado" se caiu ANTES de conectar (DNS, recusa, TLS). Conexão
      // que caiu depois de enviar (reset, socket fechado) pode ter gerado e cobrado.
      return connectionFailure(error)
        ? { kind: 'error', reason: 'unavailable', certainty: 'rejected' }
        : { kind: 'error', reason: 'unavailable', certainty: 'uncertain' }
    // 2xx que o SDK não conseguiu ler (corpo cortado, JSON inválido): o fornecedor gerou.
    if (status >= 200 && status < 300)
      return { kind: 'error', reason: 'unavailable', certainty: 'uncertain', status }
    const hint = bodyHint(error)
    // Moderação do OpenRouter (403 com o pedido sinalizado): o pedido é o problema, não a chave.
    if (status === 403 && (hint.includes('moderation') || hint.includes('flagged')))
      return { kind: 'error', reason: 'invalid_request', certainty: 'rejected', status }
    if (status === 401 || status === 403)
      return { kind: 'error', reason: 'auth', certainty: 'rejected', status }
    if (status === 402) return { kind: 'error', reason: 'quota', certainty: 'rejected', status }
    if (status === 429)
      return {
        kind: 'error',
        // Só o código da OpenAI para crédito acabado; "quota" solto em mensagem de upstream é
        // limite de taxa e não pode pausar o fornecedor.
        reason: hint.includes('insufficient_quota') ? 'quota' : 'rate_limit',
        certainty: 'rejected',
        status,
      }
    if (status === 400 && hint.includes('credit balance'))
      return { kind: 'error', reason: 'quota', certainty: 'rejected', status }
    if (status === 400 || status === 413 || status === 422)
      return { kind: 'error', reason: 'invalid_request', certainty: 'rejected', status }
    // 404 (modelo inexistente NESTE fornecedor), 408, 409, 5xx, 529 (sobrecarga da Anthropic).
    return { kind: 'error', reason: 'unavailable', certainty: 'rejected', status }
  }
  if (connectionFailure(error))
    return { kind: 'error', reason: 'unavailable', certainty: 'rejected' }
  if (
    InvalidPromptError.isInstance(error) ||
    InvalidArgumentError.isInstance(error) ||
    UnsupportedFunctionalityError.isInstance(error)
  )
    return { kind: 'error', reason: 'invalid_request', certainty: 'rejected' }
  // Resposta chegou mas veio ilegível: pode ter sido cobrada.
  return { kind: 'error', reason: 'unavailable', certainty: 'uncertain' }
}

/**
 * Saída JSON que NÃO valida nem converte: devolve o texto cru. Quem pediu valida com o próprio
 * Zod e decide o reparo (o laço de reparo é único, no `completeJson` do ai-contracts).
 */
function rawJsonOutput(
  name: string,
  schema: Record<string, unknown>,
): OutputInterface<string, string, never> {
  return {
    name: 'object',
    responseFormat: Promise.resolve({
      type: 'json' as const,
      name,
      schema: schema as never,
    }),
    parseCompleteOutput: async ({ text }) => text,
    parsePartialOutput: async ({ text }) => ({ partial: text }),
    createElementStreamTransform: () => undefined,
  }
}

/**
 * O modo estrito de JSON Schema (OpenAI e OpenRouter) exige todo objeto fechado
 * (`additionalProperties: false`) com TODAS as propriedades em `required`. Schema com campo
 * opcional vai sem estrito (o fornecedor recusaria com 400); o Zod de quem pediu valida igual.
 */
export function strictCompatible(schema: unknown, depth = 0): boolean {
  if (depth > 32) return false
  if (schema === null || typeof schema !== 'object') return true
  if (Array.isArray(schema)) return schema.every((s) => strictCompatible(s, depth + 1))
  const node = schema as Record<string, unknown>
  const properties = node.properties as Record<string, unknown> | undefined
  if (node.type === 'object' || properties) {
    if (node.additionalProperties !== false) return false
    const required = new Set(Array.isArray(node.required) ? (node.required as string[]) : [])
    if (properties && Object.keys(properties).some((k) => !required.has(k))) return false
  }
  for (const key of ['properties', '$defs', 'definitions'] as const) {
    const group = node[key]
    if (
      group &&
      typeof group === 'object' &&
      !Object.values(group).every((s) => strictCompatible(s, depth + 1))
    )
      return false
  }
  for (const key of ['items', 'anyOf', 'oneOf', 'allOf'] as const)
    if (node[key] !== undefined && !strictCompatible(node[key], depth + 1)) return false
  return true
}

function splitMessages(messages: AiMessage[]): { instructions?: string; rest: ModelMessage[] } {
  const system = messages
    .filter((m) => m.role === 'system')
    .map((m) => m.content)
    .join('\n\n')
  const rest: ModelMessage[] = messages
    .filter((m) => m.role !== 'system')
    .map((m) =>
      m.role === 'user'
        ? { role: 'user' as const, content: m.content }
        : { role: 'assistant' as const, content: m.content },
    )
  return { instructions: system || undefined, rest }
}

/** Modelos de transcrição REST que pedem `languages` (lista) no lugar de `language`. */
function usesLanguagesField(model: string): boolean {
  return model === 'gpt-transcribe' || model.startsWith('gpt-transcribe-')
}

function nonNegativeInt(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.round(value)
    : null
}

function safeReportedDuration(value: unknown): number | null {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= Number.MAX_SAFE_INTEGER
    ? value
    : null
}

function safeReportedUsd(value: unknown): number | null {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    Number.isSafeInteger(Math.ceil(value * 1_000_000))
    ? value
    : null
}

function reportedCost(metadata: unknown): number | null {
  const cost = (metadata as { openrouter?: { usage?: { cost?: unknown } } } | undefined)?.openrouter
    ?.usage?.cost
  return safeReportedUsd(cost)
}

export class AiSdkProviderGateway implements ProviderGateway {
  constructor(private readonly opts: AiSdkGatewayOptions = {}) {}

  private openRouterHeaders(): Record<string, string> {
    return {
      'X-OpenRouter-Title': OPENROUTER_TITLE,
      ...(this.opts.openRouterReferer ? { 'HTTP-Referer': this.opts.openRouterReferer } : {}),
    }
  }

  private model(call: ProviderTextCall, strict: boolean): LanguageModel {
    const fetchImpl = this.opts.fetchImpl
    if (call.provider === 'openai')
      // Chat Completions (não Responses): não guarda a conversa no fornecedor por padrão.
      return createOpenAI({ apiKey: call.apiKey, fetch: fetchImpl }).chat(call.model)
    if (call.provider === 'anthropic')
      return createAnthropic({ apiKey: call.apiKey, fetch: fetchImpl })(call.model)
    return createOpenRouter({
      apiKey: call.apiKey,
      baseURL: OPENROUTER_BASE,
      compatibility: 'strict',
      headers: this.openRouterHeaders(),
      fetch: fetchImpl,
    }).chat(call.model, {
      usage: { include: true },
      structuredOutputs: { strict },
      // As mesmas preferências de rota de antes (Estúdio): só provedor que aceita todos os
      // parâmetros e, com teto de preço, nunca uma rota mais cara que a reserva.
      extraBody: {
        provider: {
          require_parameters: true,
          ...(call.priceCaps
            ? {
                max_price: {
                  prompt: call.priceCaps.prompt,
                  completion: call.priceCaps.completion,
                  ...(call.priceCaps.request !== undefined
                    ? { request: call.priceCaps.request }
                    : {}),
                },
              }
            : {}),
        },
      },
    })
  }

  async generate(call: ProviderTextCall): Promise<ProviderTextOutcome> {
    if (call.signal.aborted) return { kind: 'error', reason: 'timeout', certainty: 'rejected' }
    const { instructions, rest } = splitMessages(call.messages)
    const output: AiOutput = call.output
    const strict = output.type === 'json' && strictCompatible(output.schema)
    try {
      const result = await generateText({
        model: this.model(call, strict),
        instructions,
        messages: rest,
        maxOutputTokens: call.maxOutputTokens,
        temperature: call.temperature,
        maxRetries: 0,
        abortSignal: call.signal,
        providerOptions: { openai: { strictJsonSchema: strict } },
        ...(output.type === 'json' ? { output: rawJsonOutput(output.name, output.schema) } : {}),
      })
      const generationId =
        call.provider === 'openrouter' && /^gen-[0-9A-Za-z-]{1,124}$/.test(result.response.id ?? '')
          ? result.response.id
          : null
      return {
        kind: 'ok',
        text: result.text,
        inputTokens: nonNegativeInt(result.usage.inputTokens),
        outputTokens: nonNegativeInt(result.usage.outputTokens),
        reportedCostUsd:
          call.provider === 'openrouter' ? reportedCost(result.providerMetadata) : null,
        generationId,
      }
    } catch (error) {
      return classifyProviderError(error, call.signal)
    }
  }

  async transcribe(call: ProviderTranscribeCall): Promise<ProviderTranscribeOutcome> {
    if (call.signal.aborted) return { kind: 'error', reason: 'timeout', certainty: 'rejected' }
    if (call.provider === 'openrouter') return this.transcribeOpenRouter(call)
    if (call.provider !== 'openai')
      return { kind: 'error', reason: 'invalid_request', certainty: 'rejected' }
    try {
      const result = await transcribe({
        model: createOpenAI({ apiKey: call.apiKey, fetch: this.opts.fetchImpl }).transcription(
          call.model,
        ),
        audio: call.audio,
        maxRetries: 0,
        abortSignal: call.signal,
        providerOptions: {
          openai: {
            // O `gpt-transcribe` recebe o idioma em `languages` (o SDK só converte no tempo real).
            ...(usesLanguagesField(call.model)
              ? { languages: [call.language] }
              : { language: call.language }),
            temperature: 0,
            ...(call.prompt ? { prompt: call.prompt } : {}),
            ...(call.keywords?.length ? { keywords: call.keywords } : {}),
          },
        },
      })
      return {
        kind: 'ok',
        text: result.text,
        durationSeconds: safeReportedDuration(result.durationInSeconds),
      }
    } catch (error) {
      return classifyProviderError(error, call.signal)
    }
  }

  /**
   * Transcrição pelo OpenRouter (o AI SDK não cobre). Mesmas regras de antes: `data_collection:
   * 'deny'`, o prompt e as palavras-chave vão ao provedor que atende (a OpenAI) com os nomes dele, e
   * o corpo de erro é descartado sem ler (pode ecoar o pedido).
   */
  private async transcribeOpenRouter(
    call: ProviderTranscribeCall,
  ): Promise<ProviderTranscribeOutcome> {
    const doFetch = this.opts.fetchImpl ?? fetch
    const data = Buffer.from(
      call.audio.buffer,
      call.audio.byteOffset,
      call.audio.byteLength,
    ).toString('base64')
    const openai: Record<string, unknown> = {}
    if (call.prompt) openai.prompt = call.prompt
    if (call.keywords?.length) openai.keywords = call.keywords
    let res: Response
    try {
      res = await doFetch(`${OPENROUTER_BASE}/audio/transcriptions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${call.apiKey}`,
          'Content-Type': 'application/json',
          ...this.openRouterHeaders(),
        },
        signal: call.signal,
        redirect: 'error',
        body: JSON.stringify({
          model: call.model,
          input_audio: { data, format: call.format },
          language: call.language,
          temperature: 0,
          provider: { data_collection: 'deny', options: { openai } },
        }),
      })
    } catch (error) {
      if (call.signal.aborted || isAbort(error))
        return { kind: 'error', reason: 'timeout', certainty: 'uncertain' }
      return {
        kind: 'error',
        reason: 'unavailable',
        certainty: connectionFailure(error) ? 'rejected' : 'uncertain',
      }
    }
    if (!res.ok) {
      await res.body?.cancel().catch(() => undefined)
      const status = res.status
      if (status === 401 || status === 403)
        return { kind: 'error', reason: 'auth', certainty: 'rejected', status }
      if (status === 402) return { kind: 'error', reason: 'quota', certainty: 'rejected', status }
      if (status === 429)
        return { kind: 'error', reason: 'rate_limit', certainty: 'rejected', status }
      if (status === 408 || status >= 500)
        return { kind: 'error', reason: 'unavailable', certainty: 'rejected', status }
      if (status === 400 || status === 413 || status === 422)
        return { kind: 'error', reason: 'invalid_request', certainty: 'rejected', status }
      // Modelo ausente ou falha do fornecedor permite procurar outro elo.
      return { kind: 'error', reason: 'unavailable', certainty: 'rejected', status }
    }
    let body: unknown
    try {
      body = await res.json()
    } catch {
      return { kind: 'error', reason: 'unavailable', certainty: 'uncertain', status: res.status }
    }
    const text = (body as { text?: unknown } | null)?.text
    if (typeof text !== 'string')
      return { kind: 'error', reason: 'unavailable', certainty: 'uncertain', status: res.status }
    // OpenRouter STT's JSON response reports billing usage even without verbose_json.
    const usage = (body as { usage?: { seconds?: unknown; cost?: unknown } }).usage
    const rawDuration = usage?.seconds ?? (body as { duration?: unknown }).duration
    const durationSeconds = safeReportedDuration(rawDuration)
    return {
      kind: 'ok',
      text,
      durationSeconds,
      reportedCostUsd: safeReportedUsd(usage?.cost),
    }
  }

  async lookupGeneration(generationId: string, apiKey: string): Promise<GenerationLookup> {
    const doFetch = this.opts.fetchImpl ?? fetch
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 10_000)
    try {
      const res = await doFetch(
        `${OPENROUTER_BASE}/generation?id=${encodeURIComponent(generationId)}`,
        {
          headers: { Authorization: `Bearer ${apiKey}` },
          signal: controller.signal,
          redirect: 'error',
        },
      )
      if (!res.ok) {
        await res.body?.cancel().catch(() => undefined)
        return { found: false }
      }
      const body = (await res.json().catch(() => null)) as { data?: Record<string, unknown> } | null
      const data = body?.data
      if (!data || data.id !== generationId) return { found: false }
      const cost = data.total_cost
      return {
        found: true,
        generationId,
        costUsd: safeReportedUsd(cost),
        inputTokens: nonNegativeInt(data.native_tokens_prompt),
        outputTokens: nonNegativeInt(data.native_tokens_completion),
      }
    } catch {
      return { found: false }
    } finally {
      clearTimeout(timer)
    }
  }
}

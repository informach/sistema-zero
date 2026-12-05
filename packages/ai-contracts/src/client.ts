import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import type { ZodType } from 'zod'
import { type AiStatusView, aiStatusViewSchema } from './admin'
import {
  type AiGenerationLookupRequest,
  type AiGenerationLookupResult,
  type AiTranscribeRequest,
  type AiTranscribeResult,
  aiGenerationLookupResultSchema,
  aiTranscribeResultSchema,
} from './audio'
import {
  type AiAttempt,
  type AiCompleteRequest,
  type AiCompleteResult,
  type AiCompleteSuccess,
  type AiErrorKind,
  type AiMessage,
  aiCompleteResultSchema,
} from './complete'
import type { AiUse } from './uses'

/** Resposta crua de uma chamada ao serviço (pelo gateway). */
export interface AiTransportResponse {
  status: number
  body: unknown
}

/** Envia ao gateway um pedido já assinado. `path` começa em `/ai/...`. */
export type AiSender = (input: {
  method: 'GET' | 'POST'
  path: string
  body?: unknown
  timeoutMs: number
  signal?: AbortSignal
}) => Promise<AiTransportResponse>

/** Falha de transporte ou resposta fora do contrato (o serviço de IA não respondeu direito). */
export class AiClientError extends Error {
  constructor(
    message: string,
    readonly kind: AiErrorKind,
    readonly status?: number,
    /** Código do envelope de erro da borda (ex.: `CIRCUIT_OPEN`), quando veio. */
    readonly code?: string,
  ) {
    super(message)
    this.name = 'AiClientError'
  }
}

/**
 * Remetente HMAC de consumidor (mesma assinatura canônica do helpdesk/fiscal/referrals): o gateway
 * confere `x-consumer-id` + `x-signature` e injeta o token interno do serviço de IA.
 */
export function createGatewaySender(opts: {
  gatewayUrl: string
  consumerId: string
  hmacSecret: string
  fetchImpl?: typeof fetch
  now?: () => number
}): AiSender {
  const baseUrl = opts.gatewayUrl.replace(/\/$/, '')
  return async ({ method, path, body, timeoutMs, signal }) => {
    // O `fetch` global é lido a cada chamada, não na criação: o cliente fica em cache no processo
    // e um `fetch` capturado cedo ignoraria a troca feita depois (instrumentação, dublês de teste).
    const doFetch = opts.fetchImpl ?? globalThis.fetch
    const rawBody = body === undefined ? '' : JSON.stringify(body)
    const ts = Math.floor((opts.now?.() ?? Date.now()) / 1000)
    const signature = signHmac(
      opts.hmacSecret,
      canonicalHmacMessage({ method, path, body: rawBody }),
      ts,
    )
    // AbortController + clearTimeout (não AbortSignal.timeout): o timer pendente pendura o bun test.
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    const onAbort = () => controller.abort()
    signal?.addEventListener('abort', onAbort, { once: true })
    try {
      const res = await doFetch(`${baseUrl}${path}`, {
        method,
        headers: {
          ...(rawBody ? { 'content-type': 'application/json' } : {}),
          'x-consumer-id': opts.consumerId,
          'x-signature': `t=${ts},v1=${signature}`,
        },
        body: rawBody || undefined,
        signal: controller.signal,
        redirect: 'error',
      })
      const text = await res.text()
      let parsed: unknown = null
      if (text) {
        try {
          parsed = JSON.parse(text)
        } catch {
          parsed = null
        }
      }
      return { status: res.status, body: parsed }
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
    }
  }
}

/** Margem do transporte além do prazo que o serviço respeita (rede + gateway). */
const TRANSPORT_MARGIN_MS = 5_000

function transportFailure(error: unknown, signal?: AbortSignal): AiClientError {
  if (signal?.aborted) return new AiClientError('Pedido cancelado', 'unavailable')
  if (error instanceof AiClientError) return error
  return new AiClientError('Serviço de IA indisponível', 'unavailable')
}

function errorCode(body: unknown): string | undefined {
  const code = (body as { error?: { code?: unknown } } | null)?.error?.code
  return typeof code === 'string' ? code.slice(0, 64) : undefined
}

function parseOrFail<T>(schema: ZodType<T>, response: AiTransportResponse, what: string): T {
  // 404 da borda = a rota /ai/* não existe (gateway sem AI_URL): o serviço não foi implantado.
  // 503 é indisponível (circuito aberto, serviço caindo), nunca "não configurado".
  if (response.status === 404)
    throw new AiClientError(
      'Serviço de IA não configurado',
      'not_configured',
      404,
      errorCode(response.body),
    )
  if (response.status >= 400)
    throw new AiClientError(
      `${what} recusado (${response.status})`,
      'unavailable',
      response.status,
      errorCode(response.body),
    )
  const parsed = schema.safeParse(response.body)
  if (!parsed.success) throw new AiClientError(`${what}: resposta fora do contrato`, 'unavailable')
  return parsed.data
}

export interface AiClient {
  complete(request: AiCompleteRequest, signal?: AbortSignal): Promise<AiCompleteResult>
  transcribe(request: AiTranscribeRequest, signal?: AbortSignal): Promise<AiTranscribeResult>
  lookupGeneration(request: AiGenerationLookupRequest): Promise<AiGenerationLookupResult>
  status(): Promise<AiStatusView>
}

export function createAiClient(send: AiSender): AiClient {
  return {
    async complete(request, signal) {
      const timeoutMs = (request.timeoutMs ?? 60_000) + TRANSPORT_MARGIN_MS
      let response: AiTransportResponse
      try {
        response = await send({
          method: 'POST',
          path: '/ai/internal/complete',
          body: request,
          timeoutMs,
          signal,
        })
      } catch (error) {
        throw transportFailure(error, signal)
      }
      return parseOrFail(aiCompleteResultSchema, response, 'IA')
    },
    async transcribe(request, signal) {
      const timeoutMs = (request.timeoutMs ?? 30_000) + TRANSPORT_MARGIN_MS
      let response: AiTransportResponse
      try {
        response = await send({
          method: 'POST',
          path: '/ai/internal/transcribe',
          body: request,
          timeoutMs,
          signal,
        })
      } catch (error) {
        throw transportFailure(error, signal)
      }
      return parseOrFail(aiTranscribeResultSchema, response, 'Transcrição')
    },
    async lookupGeneration(request) {
      let response: AiTransportResponse
      try {
        response = await send({
          method: 'POST',
          path: '/ai/internal/generations/lookup',
          body: request,
          timeoutMs: 15_000,
        })
      } catch (error) {
        throw transportFailure(error)
      }
      return parseOrFail(aiGenerationLookupResultSchema, response, 'Consulta da geração')
    },
    async status() {
      let response: AiTransportResponse
      try {
        response = await send({ method: 'GET', path: '/ai/internal/status', timeoutMs: 10_000 })
      } catch (error) {
        throw transportFailure(error)
      }
      return parseOrFail(aiStatusViewSchema, response, 'Estado da IA') as AiStatusView
    },
  }
}

/** Falha de `completeJson`: sem configuração, fora do ar ou JSON inválido depois do reparo. */
export class AiJsonError extends Error {
  constructor(
    message: string,
    readonly kind: AiErrorKind | 'invalid_output',
    /** Todas as tentativas (inclusive as dos reparos), para registro de custo. */
    readonly attempts: AiAttempt[],
  ) {
    super(message)
    this.name = 'AiJsonError'
  }
}

/** Tira cercas de código (```json ... ```) que alguns modelos põem em volta do JSON. */
export function stripCodeFences(text: string): string {
  const trimmed = text.trim()
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed)
  return fenced?.[1] ?? trimmed
}

/**
 * O mínimo de um schema Zod 4 que o `completeJson` usa. Estrutural de propósito: cada pacote
 * tem a sua versão do Zod 4 (4.3, 4.5…) e o tipo nominal de uma não aceita o da outra.
 */
export interface AiJsonSchemaSource<T> {
  safeParse(input: unknown): { success: true; data: T } | { success: false }
  toJSONSchema(params?: { target?: string }): unknown
}

export const JSON_REPAIR_NUDGE =
  'Sua resposta anterior não era um JSON válido no formato pedido. Responda de novo, só com o JSON, sem texto em volta.'

export interface CompleteJsonInput<T> {
  use: AiUse
  system: string
  user: string
  schema: AiJsonSchemaSource<T>
  /** Nome do formato (vai ao fornecedor junto do JSON Schema). */
  name: string
  maxOutputTokens: number
  temperature?: number
  /** Reparos quando a resposta não valida (padrão 1, ou seja, até 2 chamadas). */
  repairs?: number
  timeoutMs?: number
  signal?: AbortSignal
  /** Chamado a cada resposta do serviço (para registrar custo por tentativa). */
  onResult?: (result: AiCompleteResult) => void | Promise<void>
}

/**
 * Pede uma resposta em JSON validada pelo Zod. O JSON Schema sai do próprio Zod
 * (`z.toJSONSchema`), então o chamador não mantém um schema escrito à mão em paralelo.
 */
export async function completeJson<T>(
  client: AiClient,
  input: CompleteJsonInput<T>,
): Promise<{ value: T; result: AiCompleteSuccess; attempts: AiAttempt[] }> {
  const jsonSchema = input.schema.toJSONSchema({ target: 'draft-7' }) as Record<string, unknown>
  const repairs = Math.max(0, Math.min(2, input.repairs ?? 1))
  const messages: AiMessage[] = [
    { role: 'system', content: input.system },
    { role: 'user', content: input.user },
  ]
  const attempts: AiAttempt[] = []
  let lastText = ''
  for (let round = 0; round <= repairs; round++) {
    const turn: AiMessage[] =
      round === 0
        ? messages
        : [
            ...messages,
            { role: 'assistant', content: lastText.slice(0, 20_000) },
            { role: 'user', content: JSON_REPAIR_NUDGE },
          ]
    const result = await client.complete(
      {
        use: input.use,
        messages: turn,
        output: { type: 'json', name: input.name, schema: jsonSchema },
        maxOutputTokens: input.maxOutputTokens,
        temperature: input.temperature,
        timeoutMs: input.timeoutMs,
      },
      input.signal,
    )
    attempts.push(...result.attempts)
    await input.onResult?.(result)
    if (!result.ok) throw new AiJsonError(result.message, result.kind, attempts)
    lastText = result.text
    let candidate: unknown
    try {
      candidate = JSON.parse(stripCodeFences(result.text))
    } catch {
      continue
    }
    const parsed = input.schema.safeParse(candidate)
    if (parsed.success) return { value: parsed.data, result, attempts }
  }
  throw new AiJsonError('A IA respondeu fora do formato pedido', 'invalid_output', attempts)
}

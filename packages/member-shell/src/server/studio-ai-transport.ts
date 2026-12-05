import 'server-only'
import type { AiCompleteResult } from '@sistemazero/ai-contracts'
import { AiClientError } from '@sistemazero/ai-contracts/client'
import type {
  StudioAiActor,
  StudioAiReservation,
  StudioAiRunRequest,
  StudioAiSettlement,
} from '@sistemazero/core/ai-credits'
import { aiClient } from './ai'
import type { MembersClient } from './clients'
import { type PensaJsonTransport, PensaLlmError, serviceTimeoutMs } from './pensa-llm'

const GENERATION_ID = /^gen-[0-9A-Za-z-]{1,124}$/

function tokens(value: number | null | undefined) {
  return typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= 10_000_000
    ? value
    : undefined
}

/**
 * O registro de uma tentativa a partir da resposta do serviço de IA. Custo conhecido = confirmado
 * (o do OpenRouter vem da resposta; o direto, da tabela de preços do serviço). Sem custo = incerto
 * (a conferência resolve pelo `gen-…` do OpenRouter). Nunca inventa custo zero.
 */
export function settlementFrom(result: AiCompleteResult): Omit<StudioAiSettlement, 'attempt'> {
  if (!result.ok) return { status: result.certainty === 'uncertain' ? 'uncertain' : 'rejected' }
  const generationId =
    result.generationId && GENERATION_ID.test(result.generationId) ? result.generationId : undefined
  const actualMicroUsd =
    result.costUsd !== null && Number.isFinite(result.costUsd) && result.costUsd <= 1000
      ? // The service already rounded up to whole micro-dollars; round (not ceil) so the float
        // division back and forth never adds one micro-dollar to the family's bill.
        Math.round(result.costUsd * 1_000_000)
      : undefined
  return {
    status:
      result.certainty === 'confirmed' && actualMicroUsd !== undefined ? 'confirmed' : 'uncertain',
    ...(actualMicroUsd === undefined ? {} : { actualMicroUsd }),
    ...(generationId ? { generationId } : {}),
    promptTokens: tokens(result.inputTokens),
    completionTokens: tokens(result.outputTokens),
    provider: result.provider,
    model: result.model.slice(0, 160),
  }
}

/** Edge answers that prove the AI service never received the attempt (nothing billed). */
const EDGE_REFUSED = new Set([400, 401, 403, 404, 413, 429])
const EDGE_NO_UPSTREAM = new Set(['CIRCUIT_OPEN', 'NO_UPSTREAM_AVAILABLE'])
export function edgeNeverRan(error: unknown): boolean {
  if (!(error instanceof AiClientError)) return false
  // O cliente recusou o pedido antes de enviar (contrato do ai-contracts): nada saiu daqui.
  if (error.status === undefined) return error.kind === 'invalid_request'
  if (EDGE_REFUSED.has(error.status)) return true
  return error.status === 503 && error.code !== undefined && EDGE_NO_UPSTREAM.has(error.code)
}

/** Inference stays behind the AI service; Members owns every durable permission and settlement. */
export function createStudioAiTransport(input: {
  members: Pick<MembersClient, 'studioAiUsage'>
  actor: StudioAiActor
  request: StudioAiRunRequest
  reservation: Extract<StudioAiReservation, { allowed: true }>
  signal?: AbortSignal
  /** Durable builder resumes at the next ledger attempt, never dispatching attempt 1 again. */
  completedAttempts?: number
  /** Optional current authority check after credit dispatch, before any provider request. */
  beforeProviderDispatch?: () => Promise<void>
}): { transport: PensaJsonTransport; finish: () => Promise<void> } {
  let attempt = input.completedAttempts ?? 0
  if (!Number.isSafeInteger(attempt) || attempt < 0 || attempt >= input.request.maxAttempts)
    throw new PensaLlmError('Contador de tentativas inválido', undefined, false)
  const { members, actor, request, reservation } = input
  const call = async (action: Parameters<MembersClient['studioAiUsage']>[1]) => {
    const result = await members.studioAiUsage(actor, action)
    if (result.status !== 200 || !result.body)
      throw new PensaLlmError('Registro de uso de IA indisponível', undefined, false)
    return result.body
  }
  const settle = async (settlement: StudioAiSettlement) => {
    // Safe to retry only this idempotent acknowledgement, never the dispatch or inference.
    for (let n = 0; ; n++) {
      try {
        await call({ operation: 'settle', runId: request.runId, settlement })
        return
      } catch (error) {
        if (n === 1) throw error
      }
    }
  }
  const transport: PensaJsonTransport = async (body, bodyTimeoutMs, signal) => {
    const caller = signal ?? input.signal
    if (caller?.aborted || ++attempt > request.maxAttempts)
      throw new PensaLlmError('Operação de IA encerrada', undefined, false)
    const serialized = JSON.stringify(body)
    if (
      body.model !== request.model ||
      body.maxOutputTokens !== request.maxOutputTokens ||
      Buffer.byteLength(serialized, 'utf8') > request.inputBytes
    )
      throw new PensaLlmError('Contexto ultrapassou a reserva de IA', undefined, false)
    const client = aiClient()
    if (!client) throw new PensaLlmError('IA não configurada', 503, false)
    const { dispatch } = await call({ operation: 'dispatch', runId: request.runId, attempt })
    if (!dispatch || dispatch.source !== reservation.source)
      throw new PensaLlmError('Permissão de IA inválida', undefined, false)
    if (dispatch.source === 'openrouter' && !dispatch.apiKey)
      throw new PensaLlmError('Conexão de IA indisponível', 503, false)
    if (caller?.aborted) {
      await settle({ attempt, status: 'rejected' })
      throw new PensaLlmError('Operação cancelada antes da chamada', undefined, false)
    }
    if (input.beforeProviderDispatch) {
      try {
        await input.beforeProviderDispatch()
        caller?.throwIfAborted()
      } catch (cause) {
        // No provider request has started: settle this reserved attempt as rejected.
        await settle({ attempt, status: 'rejected' })
        throw cause
      }
    }
    let recorded = false
    try {
      let result: AiCompleteResult
      try {
        // The caller cannot supply provider preferences, tools, plugins or image billing: the AI
        // service applies the reserved price caps and never falls back after a possible charge.
        result = await client.complete(
          {
            use: body.use,
            messages: body.messages,
            output: body.output,
            maxOutputTokens: body.maxOutputTokens,
            temperature: body.temperature,
            priceCaps: {
              prompt: reservation.priceCaps.prompt,
              completion: reservation.priceCaps.completion,
              request: reservation.priceCaps.request,
            },
            fallbackOnUncertain: false,
            timeoutMs: body.timeoutMs ?? serviceTimeoutMs(bodyTimeoutMs),
            ...(dispatch.source === 'openrouter' && dispatch.apiKey
              ? { credential: { provider: 'openrouter' as const, apiKey: dispatch.apiKey } }
              : {}),
          },
          caller,
        )
      } catch (error) {
        // Only edge answers that prove the service never ran this attempt count as nothing billed.
        // A 502/504/5xx can be a connection that dropped mid-call (deploy, crash): keep the estimate.
        const rejected = edgeNeverRan(error)
        await settle({ attempt, status: rejected ? 'rejected' : 'uncertain' })
        recorded = true
        if (error instanceof AiClientError && error.kind === 'not_configured')
          throw new PensaLlmError('IA não configurada', 503, false)
        throw new PensaLlmError('Provedor de IA indisponível', 502, false)
      }
      await settle({ ...settlementFrom(result), attempt })
      recorded = true
      if (!result.ok)
        throw new PensaLlmError(
          result.kind === 'not_configured' ? 'IA não configurada' : 'Provedor de IA indisponível',
          result.kind === 'not_configured' ? 503 : 502,
          false,
        )
      return result.text
    } catch (cause) {
      if (!recorded) await settle({ attempt, status: 'uncertain' })
      if (cause instanceof PensaLlmError) throw cause
      throw new PensaLlmError('A chamada de IA foi interrompida', undefined, false)
    }
  }
  return {
    transport,
    finish: async () => {
      try {
        await call({ operation: 'finish', runId: request.runId })
      } catch {
        console.error('[studio-ai] fechamento pendente; reserva expira pela política do servidor', {
          runId: request.runId,
        })
      }
    },
  }
}

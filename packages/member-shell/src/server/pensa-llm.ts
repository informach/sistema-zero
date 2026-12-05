import 'server-only'
import type { AiOutput, AiUse } from '@sistemazero/ai-contracts'
import { AiClientError, stripCodeFences } from '@sistemazero/ai-contracts/client'
import type { ZodType } from 'zod'
import { aiClient } from './ai'

/**
 * Geração estruturada compartilhada pelo Pensa e pelo Estúdio, pelo serviço de IA
 * (@sistemazero/ai): ele escolhe fornecedor e modelo de cada uso (fila configurável no Admin).
 */

/** Prazo padrão para a resposta (além dele, mais o tempo de conexão). */
const DEFAULT_BODY_TIMEOUT_MS = 30_000
const CONNECT_TIMEOUT_MS = 30_000

export class PensaLlmError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    /** Timeout de corpo não re-tenta: a repetição esperaria o relógio inteiro de novo. */
    readonly retryable: boolean = true,
  ) {
    super(message)
    this.name = 'PensaLlmError'
  }
}

export interface PensaWireMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

/** A IA está ligada neste servidor? (sem ela o chat do Pensa não funciona — não há fallback). */
export function pensaLlmAvailable(): boolean {
  return aiClient() !== null
}

/** Um pedido de geração, neutro de fornecedor: o serviço de IA escolhe fornecedor e modelo. */
export interface PensaCompletionBody {
  /** Rótulo da operação (no Estúdio, o da reserva de créditos, ex.: `ai:zappy`). */
  model: string
  use: AiUse
  messages: PensaWireMessage[]
  temperature: number
  maxOutputTokens: number
  output: AiOutput
}

/** Executa uma geração e devolve o texto do modelo. */
export type PensaJsonTransport = (
  body: PensaCompletionBody,
  bodyTimeoutMs: number,
  signal?: AbortSignal,
) => Promise<string>

/** Prazo total do pedido ao serviço de IA (conexão + corpo), dentro do teto da rota do gateway. */
export function serviceTimeoutMs(bodyTimeoutMs: number): number {
  return Math.min(180_000, Math.max(5_000, CONNECT_TIMEOUT_MS + bodyTimeoutMs))
}

/**
 * Transporte padrão (Pensa): o serviço de IA direto, sem a reserva de créditos do Estúdio.
 * As falhas nunca embutem o corpo do fornecedor; a fila de reserva já roda dentro do serviço,
 * então falha do serviço não re-tenta aqui.
 */
export const serviceTransport: PensaJsonTransport = async (body, bodyTimeoutMs, signal) => {
  const client = aiClient()
  if (!client) throw new PensaLlmError('IA não configurada', 503, false)
  let result: Awaited<ReturnType<typeof client.complete>>
  try {
    result = await client.complete(
      {
        use: body.use,
        messages: body.messages,
        output: body.output,
        maxOutputTokens: body.maxOutputTokens,
        temperature: body.temperature,
        timeoutMs: serviceTimeoutMs(bodyTimeoutMs),
      },
      signal,
    )
  } catch (error) {
    if (signal?.aborted) throw new PensaLlmError('Operação abortada', undefined, false)
    if (error instanceof AiClientError && error.kind === 'not_configured')
      throw new PensaLlmError('IA não configurada', 503, false)
    throw new PensaLlmError('Provedor de IA indisponível', 502, false)
  }
  if (!result.ok)
    throw new PensaLlmError(
      result.kind === 'not_configured' ? 'IA não configurada' : 'Provedor de IA indisponível',
      result.kind === 'not_configured' ? 503 : result.kind === 'invalid_request' ? 400 : 502,
      false,
    )
  return result.text
}

/** Aviso da 2ª tentativa (JSON cortado/fora do schema) — ver o laço de reparo. */
const JSON_REPAIR_NUDGE =
  'Sua resposta anterior veio CORTADA ou fora do formato. Responda AGORA um ÚNICO objeto JSON VÁLIDO e COMPLETO que obedeça ao schema do começo ao fim, sem texto antes ou depois. Se precisar caber, seja mais ENXUTO no texto de cada campo (menos palavras), mas não remova campos obrigatórios nem itens essenciais do plano.'

/**
 * Saída ESTRUTURADA validada: JSON Schema ao fornecedor + parse Zod. 1 reparo em JSON/shape
 * inválido (com aviso); segunda falha → `PensaLlmError`. Não-streaming (sínteses são chamadas
 * curtas de servidor).
 */
export async function completePensaJson<T>(opts: {
  system: string
  user: string
  schema: ZodType<T>
  jsonSchema: Record<string, unknown>
  schemaName: string
  /** Uso no serviço de IA (fila e modelo próprios). Padrão: `pensa`. */
  use?: AiUse
  /** Rótulo da operação (o Estúdio confere com o da reserva). */
  model?: string
  maxTokens?: number
  temperature?: number
  /** Alguns fluxos cobram uma chamada exata e não podem reparar com nova geração. */
  maxAttempts?: 1 | 2
  /**
   * Prazo para a resposta chegar inteira (default 30s). Sem stream, o fornecedor entrega o JSON
   * só ao FIM da geração — sínteses longas (planos com maxTokens 8000) precisam de folga maior.
   */
  bodyTimeoutMs?: number
  transport?: PensaJsonTransport
  signal?: AbortSignal
}): Promise<T> {
  const use = opts.use ?? 'pensa'
  const transport = opts.transport ?? serviceTransport
  const baseMessages: PensaWireMessage[] = [
    { role: 'system', content: opts.system },
    { role: 'user', content: opts.user },
  ]
  let lastError: unknown
  const maxAttempts = opts.maxAttempts ?? 2
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    // 2ª tentativa: o 1º erro de um plano grande costuma ser JSON CORTADO (estourou os tokens)
    // ou fora do schema. Pede um JSON válido e mais enxuto em vez de repetir o mesmo pedido.
    const messages =
      attempt === 0
        ? baseMessages
        : [...baseMessages, { role: 'user' as const, content: JSON_REPAIR_NUDGE }]
    try {
      if (opts.signal?.aborted) throw new PensaLlmError('Operação abortada', undefined, false)
      const text = await transport(
        {
          model: opts.model ?? `ai:${use}`,
          use,
          messages,
          temperature: opts.temperature ?? 0.3,
          maxOutputTokens: opts.maxTokens ?? 1600,
          output: { type: 'json', name: opts.schemaName, schema: opts.jsonSchema },
        },
        opts.bodyTimeoutMs ?? DEFAULT_BODY_TIMEOUT_MS,
        opts.signal,
      )
      if (!text.trim()) throw new PensaLlmError('IA devolveu resposta vazia')
      const parsed = opts.schema.safeParse(JSON.parse(stripCodeFences(text)))
      if (!parsed.success) throw new PensaLlmError('IA devolveu JSON fora do contrato')
      return parsed.data
    } catch (err) {
      lastError = err
      // Falha do serviço/fornecedor, chave ou relógio não melhora com reparo; só o JSON ruim.
      if (err instanceof PensaLlmError && !err.retryable) throw err
      if (err instanceof PensaLlmError && err.status && err.status < 500 && err.status !== 429)
        throw err
    }
  }
  throw lastError instanceof Error ? lastError : new PensaLlmError('IA indisponível')
}

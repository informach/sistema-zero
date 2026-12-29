import type { AiAttemptView } from '@sistemazero/helpdesk-contracts'
import type { ZodType } from 'zod'

/**
 * Porta fina sobre a IA do help desk. O TicketAiService monta os prompts + o
 * schema Zod e chama `complete`; a impl real (`ServiceLlmClient`) fala com o
 * serviço de IA (@sistemazero/ai) pelo gateway, que escolhe fornecedor e modelo.
 *
 * `not_configured` = IA desligada (503); `unavailable` = erro do upstream/rede (502);
 * `invalid_output` = a IA não devolveu JSON no contrato (502; o worker re-tenta).
 */
export type LlmErrorKind = 'not_configured' | 'unavailable' | 'invalid_output'

export class LlmError extends Error {
  constructor(
    message: string,
    readonly kind: LlmErrorKind,
    options?: ErrorOptions,
  ) {
    super(message, options)
    this.name = 'LlmError'
  }
}

export interface LlmCompleteInput<T> {
  system: string
  user: string
  /** Validador Zod da resposta (contrato do serviço). */
  schema: ZodType<T>
  /** Rótulo p/ observabilidade/teste (ex.: 'classify', 'draft'). */
  label?: string
  maxTokens?: number
  temperature?: number
  deadline?: Date
  maxAttempts?: number
  beforeAttempt?: (attempt: number) => Promise<void>
  onAttempt?: (attempt: AiAttemptView) => Promise<void>
  /**
   * Usa só o modelo que a avaliação do piloto confere (o 1º da fila do helpdesk), sem reserva
   * para outro modelo: resposta de modelo não avaliado nunca vai ao cliente.
   */
  pinModel?: boolean
}

export interface LlmClient {
  /** Há chave/modelo configurados? (fail-soft: sem config a IA responde 503). */
  isConfigured(): boolean
  /** Uma resposta estruturada validada pelo Zod (1 retry em JSON inválido). */
  complete<T>(input: LlmCompleteInput<T>): Promise<T>
}

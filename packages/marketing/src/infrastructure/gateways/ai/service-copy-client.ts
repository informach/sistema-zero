import {
  type AiClient,
  AiClientError,
  AiJsonError,
  completeJson,
} from '@sistemazero/ai-contracts/client'
import { type AiCompleteInput, type AiCopyApi, AiCopyError } from './ai-copy.port'

/** Quanto tempo vale a resposta do `status` do serviço de IA (botões da copy). */
const STATUS_TTL_MS = 60_000

/**
 * Copy assistida pelo serviço de IA (@sistemazero/ai), via gateway com o HMAC do marketing. O
 * serviço escolhe fornecedor e modelo (fila do uso `marketing`, configurável no Admin) e devolve
 * o texto; aqui só valida com o Zod e faz um reparo (`completeJson`).
 */
export class ServiceAiCopyClient implements AiCopyApi {
  private status: { configured: boolean; at: number } | null = null
  private refreshing: Promise<void> | null = null

  constructor(
    private readonly client: AiClient | null,
    private readonly opts: { maxTokens: number; timeoutMs: number },
    private readonly now: () => number = Date.now,
  ) {}

  /**
   * Sem o HMAC do marketing, desligada. Com ele, vale o último `status` do serviço (renovado em
   * segundo plano): até a primeira resposta, considera ligada (o 503 do pedido corrige a tela).
   */
  isConfigured(): boolean {
    if (!this.client) return false
    this.refresh()
    return this.status?.configured ?? true
  }

  private refresh(): void {
    const client = this.client
    if (!client || this.refreshing) return
    if (this.status && this.now() - this.status.at < STATUS_TTL_MS) return
    this.refreshing = client
      .status()
      .then((s) => {
        this.status = { configured: s.uses.marketing?.configured ?? false, at: this.now() }
      })
      .catch(() => {
        // Serviço fora: mantém o último estado; o pedido em si responde 502/503.
      })
      .finally(() => {
        this.refreshing = null
      })
  }

  async complete<T>(input: AiCompleteInput<T>): Promise<T> {
    if (!this.client) throw new AiCopyError('IA não configurada', 'not_configured')
    try {
      const { value } = await completeJson(this.client, {
        use: 'marketing',
        system: input.system,
        user: input.user,
        schema: input.schema,
        name: input.schemaName,
        maxOutputTokens: this.opts.maxTokens,
        temperature: 0.5,
        timeoutMs: this.opts.timeoutMs,
      })
      return value
    } catch (error) {
      if (error instanceof AiJsonError || error instanceof AiClientError) {
        if (error.kind === 'not_configured')
          throw new AiCopyError('IA não configurada', 'not_configured', { cause: error })
        if (error.kind === 'invalid_output')
          throw new AiCopyError('A IA respondeu fora do formato', 'invalid_output', {
            cause: error,
          })
        throw new AiCopyError('IA indisponível', 'unavailable', { cause: error })
      }
      throw error
    }
  }
}

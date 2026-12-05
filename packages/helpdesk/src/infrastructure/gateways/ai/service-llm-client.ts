import type { AiAttempt, AiCompleteResult, AiLink } from '@sistemazero/ai-contracts'
import { type AiClient, AiClientError, stripCodeFences } from '@sistemazero/ai-contracts/client'
import type { AiAttemptView } from '@sistemazero/helpdesk-contracts'
import {
  type LlmClient,
  type LlmCompleteInput,
  LlmError,
} from '../../../domain/ports/llm-client.port'

/** Quanto tempo vale a fila lida do serviço de IA (identidade do modelo do piloto). */
const STATUS_TTL_MS = 60_000
const REPAIR_NUDGE =
  'Sua resposta anterior veio cortada ou fora do formato. Responda AGORA um único objeto JSON válido e completo, seguindo o contrato.'

/** Custo somado das tentativas do serviço (fila). Nulo se alguma pode ter cobrado sem valor. */
function totalCost(attempts: AiAttempt[]): number | null {
  let total = 0
  for (const a of attempts) {
    if (a.outcome === 'skipped') continue
    if (a.costUsd === null) return null
    total += a.costUsd
  }
  return total
}

/**
 * IA do helpdesk pelo serviço de IA (@sistemazero/ai), via gateway com o HMAC do helpdesk. Mantém
 * o contrato de antes: uma "tentativa" do helpdesk = um pedido ao serviço (que pode passar por
 * mais de um fornecedor na fila), com `beforeAttempt` (reserva do orçamento) antes e `onAttempt`
 * (início e fim, com custo) em volta; reparo com aviso só quando o JSON vem fora do contrato.
 */
export class ServiceLlmClient implements LlmClient {
  private identity: { value: string | null; at: number } | null = null
  private refreshing: Promise<void> | null = null

  constructor(
    private readonly client: AiClient,
    private readonly opts: { maxTokens: number; timeoutMs: number },
    private readonly now: () => number = Date.now,
  ) {}

  isConfigured(): boolean {
    return true
  }

  /**
   * O modelo que a avaliação do piloto confere: o 1º elo da fila do uso `helpdesk` no serviço de
   * IA (ex.: `anthropic:claude-sonnet-4-5`). Mudou a fila no Admin → o piloto pede nova avaliação.
   * Nulo até a primeira leitura (o piloto espera alguns segundos no boot).
   */
  modelIdentity(): string | null {
    this.refresh()
    return this.identity?.value ?? null
  }

  /** Lê a fila agora (o script de avaliação precisa do valor antes de começar). */
  async loadIdentity(): Promise<string | null> {
    const status = await this.client.status()
    const value = status.uses.helpdesk?.chain[0] ?? null
    this.identity = { value, at: this.now() }
    return value
  }

  private refresh(): void {
    if (this.refreshing) return
    if (this.identity && this.now() - this.identity.at < STATUS_TTL_MS) return
    this.refreshing = this.loadIdentity()
      .then(() => undefined)
      .catch(() => {
        // Serviço fora: mantém a última identidade conhecida.
      })
      .finally(() => {
        this.refreshing = null
      })
  }

  /** O elo fixo (`fornecedor:modelo` do 1º da fila), lido na hora se ainda não houver. */
  private async pinnedLink(): Promise<AiLink> {
    const identity = this.identity?.value ?? (await this.loadIdentity().catch(() => null))
    const [provider, ...rest] = (identity ?? '').split(':')
    const model = rest.join(':')
    if (!model || (provider !== 'openai' && provider !== 'anthropic' && provider !== 'openrouter'))
      throw new LlmError('Modelo avaliado indisponível no serviço de IA', 'unavailable')
    return { provider, model }
  }

  async complete<T>(input: LlmCompleteInput<T>): Promise<T> {
    const schema = input.schema.toJSONSchema({ target: 'draft-7' }) as Record<string, unknown>
    const pin = input.pinModel ? await this.pinnedLink() : undefined
    const baseMessages = [
      { role: 'system' as const, content: input.system },
      { role: 'user' as const, content: input.user },
    ]
    const attempts = Math.max(1, Math.min(2, input.maxAttempts ?? 2))
    let lastError: unknown
    for (let attempt = 1; attempt <= attempts; attempt++) {
      if (input.deadline && input.deadline.getTime() <= this.now())
        throw new LlmError('Prazo da execução expirou', 'unavailable')
      await input.beforeAttempt?.(attempt)
      const started = this.now()
      const telemetry: AiAttemptView = {
        attempt,
        model: this.identity?.value ?? 'servico-ia:helpdesk',
        providerId: null,
        inputTokens: null,
        outputTokens: null,
        costUsd: null,
        durationMs: 0,
        outcome: 'started',
      }
      await input.onAttempt?.({ ...telemetry })
      if (input.deadline && input.deadline.getTime() <= this.now())
        throw new LlmError('Prazo da execução expirou', 'unavailable')
      const remaining = input.deadline ? input.deadline.getTime() - this.now() : this.opts.timeoutMs
      const timeoutMs = Math.max(1_000, Math.min(this.opts.timeoutMs, remaining, 180_000))
      try {
        let result: AiCompleteResult
        try {
          result = await this.client.complete({
            use: 'helpdesk',
            messages:
              attempt === 1
                ? baseMessages
                : [...baseMessages, { role: 'user' as const, content: REPAIR_NUDGE }],
            output: { type: 'json', name: input.label ?? 'resposta', schema },
            maxOutputTokens: input.maxTokens ?? this.opts.maxTokens,
            temperature: input.temperature ?? 0.4,
            timeoutMs,
            ...(pin ? { pin } : {}),
          })
        } catch (error) {
          const kind = error instanceof AiClientError ? error.kind : 'unavailable'
          throw new LlmError(
            'A IA está indisponível no momento',
            kind === 'not_configured' ? 'not_configured' : 'unavailable',
            { cause: error },
          )
        }
        telemetry.costUsd = totalCost(result.attempts)
        if (!result.ok)
          throw new LlmError(
            result.message,
            result.kind === 'not_configured' ? 'not_configured' : 'unavailable',
          )
        telemetry.model = `${result.provider}:${result.model}`
        telemetry.providerId = result.generationId
        telemetry.inputTokens = result.inputTokens
        telemetry.outputTokens = result.outputTokens
        if (!result.text.trim())
          throw new LlmError('A IA devolveu resposta vazia', 'invalid_output')
        const parsed = input.schema.safeParse(JSON.parse(stripCodeFences(result.text)))
        if (!parsed.success)
          throw new LlmError('A IA devolveu um JSON fora do contrato', 'invalid_output')
        telemetry.outcome = 'completed'
        return parsed.data
      } catch (error) {
        lastError = error
        // SÓ o parse (JSON cortado / fora do contrato) merece o aviso de reparo.
        const isParseFailure =
          error instanceof SyntaxError ||
          (error instanceof LlmError && error.kind === 'invalid_output')
        telemetry.outcome = isParseFailure ? 'invalid_output' : 'unavailable'
        if (!isParseFailure) throw error
      } finally {
        telemetry.durationMs = this.now() - started
        await input.onAttempt?.({ ...telemetry })
      }
    }
    if (lastError instanceof LlmError) throw lastError
    throw new LlmError('A IA não devolveu um resultado válido', 'invalid_output', {
      cause: lastError,
    })
  }
}

import {
  AI_BILLED_USES,
  AI_USES,
  type AiAttempt,
  type AiCompleteRequestParsed,
  type AiCompleteResult,
  type AiFailureReason,
  type AiGenerationLookupRequest,
  type AiGenerationLookupResult,
  type AiLink,
  type AiModelPrice,
  type AiProvider,
  type AiSettings,
  type AiStatusView,
  type AiTranscribeRequestParsed,
  type AiTranscribeResult,
  type AiUse,
} from '@sistemazero/ai-contracts'
import type { Logger } from '@sistemazero/core/logging'
import { creditPeriod } from '../domain/period'
import type {
  CallFunding,
  CallLedger,
  PauseStore,
  ProviderFailure,
  ProviderGateway,
} from '../domain/ports'
import { costMicroUsd, estimateTokens, microToUsd, usdToMicro } from '../domain/prices'
import type { SettingsService } from './settings.service'

/** Menos que isso de prazo não vale começar outro elo. */
const MIN_LINK_MS = 2_000
/** Folga da reserva além do prazo (uma réplica que caiu no meio libera a reserva depois disso). */
const RESERVATION_GRACE_MS = 60_000
/** Bytes de áudio por segundo (estimativa conservadora de fala comprimida, para o teto). */
const AUDIO_BYTES_PER_SECOND = 4_000
const TRANSCRIBE_PROVIDERS: ReadonlySet<AiProvider> = new Set<AiProvider>(['openai', 'openrouter'])

export interface EngineDeps {
  gateway: ProviderGateway
  ledger: CallLedger
  pauses: PauseStore
  settings: SettingsService
  apiKey: (provider: AiProvider) => string | undefined
  cooldownMs: number
  logger: Logger
  now?: () => Date
}

interface LinkPlan {
  link: AiLink
  apiKey: string
  funding: CallFunding
  price: AiModelPrice | undefined
}

type Skip = { link: AiLink; reason: AiFailureReason }

function skippedAttempt(skip: Skip): AiAttempt {
  return {
    provider: skip.link.provider,
    model: skip.link.model,
    outcome: 'skipped',
    reason: skip.reason,
    certainty: 'rejected',
    costUsd: 0,
    estimated: false,
    inputTokens: null,
    outputTokens: null,
    generationId: null,
    durationMs: 0,
  }
}

function failedAttempt(
  link: AiLink,
  failure: ProviderFailure,
  estimateMicro: number,
  ms: number,
): AiAttempt {
  return {
    provider: link.provider,
    model: link.model,
    outcome: 'failed',
    reason: failure.reason,
    certainty: failure.certainty,
    costUsd: failure.certainty === 'rejected' ? 0 : null,
    estimated: failure.certainty === 'uncertain' && estimateMicro > 0,
    inputTokens: null,
    outputTokens: null,
    generationId: null,
    durationMs: ms,
  }
}

/** Falha final: "não configurado" quando nada pôde nem ser tentado por falta de chave/liga. */
function finalFailure(
  attempts: AiAttempt[],
  ranOutOfTime: boolean,
): {
  kind: 'not_configured' | 'unavailable'
  certainty: 'uncertain' | 'rejected'
} {
  const tried = attempts.filter((a) => a.outcome !== 'skipped')
  // Prazo acabou antes do próximo elo: é indisponibilidade, não falta de configuração.
  const configless =
    !ranOutOfTime &&
    attempts.every(
      (a) => a.outcome === 'skipped' && (a.reason === 'no_key' || a.reason === 'disabled'),
    )
  return {
    kind: tried.length === 0 && configless ? 'not_configured' : 'unavailable',
    certainty: attempts.some((a) => a.certainty === 'uncertain') ? 'uncertain' : 'rejected',
  }
}

const PAUSE_REASONS = new Set<AiFailureReason>(['quota', 'auth'])

/**
 * O motor: monta a fila do uso, corta o que está indisponível (desligado, sem chave, em pausa,
 * sem preço, acima do teto) e tenta elo por elo, registrando cada um no contador central.
 */
export class AiEngine {
  constructor(private readonly deps: EngineDeps) {}

  private now(): Date {
    return this.deps.now?.() ?? new Date()
  }

  private async pausedProviders(): Promise<Map<AiProvider, Date> | null> {
    try {
      const list = await this.deps.pauses.active(this.now())
      return new Map(list.map((p) => [p.provider, p.until]))
    } catch (error) {
      this.deps.logger.warn('ai.pauses_unavailable', {
        kind: error instanceof Error ? error.name : 'unknown',
      })
      return null
    }
  }

  /**
   * Corta a fila: cada elo vira um plano (com chave e preço) ou um "pulado" com motivo.
   * `needsPrice`: uso que desconta crédito das famílias ou pedido com teto de preço.
   */
  private async plan(
    settings: AiSettings,
    use: AiUse,
    opts: {
      credentialKey?: string
      priceCaps?: { prompt: number; completion: number }
      needsPrice: boolean
      pin?: AiLink
    },
  ): Promise<{ plans: LinkPlan[]; skips: Array<{ index: number; skip: Skip }> }> {
    const configured = this.deps.settings.chain(settings, use)
    // Elo fixo (automação do helpdesk): só ele, sem reserva; fora da fila = não configurado.
    const chain = opts.pin
      ? configured.filter((l) => l.provider === opts.pin?.provider && l.model === opts.pin?.model)
      : configured
    const plans: LinkPlan[] = []
    const skips: Array<{ index: number; skip: Skip }> = []

    if (opts.credentialKey) {
      // Chave do responsável: só OpenRouter, com o modelo do OpenRouter deste uso (ou o das
      // variáveis, se o Admin tirou o OpenRouter da fila), fora do teto e da pausa.
      const envModel = this.deps.settings.envModelsView()[use].openrouter[0]
      const link =
        chain.find((l) => l.provider === 'openrouter') ??
        (!opts.pin && envModel ? { provider: 'openrouter' as const, model: envModel } : undefined)
      if (link)
        plans.push({
          link,
          apiKey: opts.credentialKey,
          funding: 'family',
          price: this.deps.settings.price(settings, link),
        })
      return { plans, skips }
    }

    const paused = await this.pausedProviders()
    chain.forEach((link, index) => {
      const provider = settings.providers[link.provider]
      const apiKey = this.deps.apiKey(link.provider)
      const price = this.deps.settings.price(settings, link)
      let reason: AiFailureReason | null = null
      if (!provider.enabled) reason = 'disabled'
      else if (!apiKey) reason = 'no_key'
      else if (!paused) reason = 'unavailable'
      else if (paused.has(link.provider)) reason = 'paused'
      else if (provider.monthlyLimitUsd !== null && !price && !opts.priceCaps) reason = 'no_price'
      else if (opts.needsPrice && !price && link.provider !== 'openrouter') reason = 'no_price'
      else if (
        opts.priceCaps &&
        price &&
        (price.input > opts.priceCaps.prompt || price.output > opts.priceCaps.completion)
      )
        reason = 'price_cap'
      if (reason || !apiKey) skips.push({ index, skip: { link, reason: reason ?? 'no_key' } })
      else plans.push({ link, apiKey, funding: 'platform', price })
    })
    return { plans, skips }
  }

  private limitFor(settings: AiSettings, provider: AiProvider) {
    const conf = settings.providers[provider]
    const period = creditPeriod(this.now(), conf.creditResetDay)
    return {
      limitMicroUsd:
        conf.monthlyLimitUsd === null ? null : Math.floor(conf.monthlyLimitUsd * 1_000_000),
      periodStart: period.start,
      periodEnd: period.end,
    }
  }

  private async pause(provider: AiProvider, reason: 'quota' | 'auth'): Promise<void> {
    try {
      await this.deps.pauses.pause({
        provider,
        reason,
        until: new Date(this.now().getTime() + this.deps.cooldownMs),
      })
      this.deps.logger.warn('ai.provider_paused', { provider, reason })
    } catch (error) {
      this.deps.logger.error('ai.pause_failed', {
        provider,
        kind: error instanceof Error ? error.name : 'unknown',
      })
    }
  }

  async complete(
    request: AiCompleteRequestParsed,
    consumer: string,
    signal?: AbortSignal,
  ): Promise<AiCompleteResult> {
    const started = this.now().getTime()
    const monotonicStarted = performance.now()
    const deadline = started + request.timeoutMs
    const settings = await this.currentSettings()
    if (!settings)
      return {
        ok: false,
        kind: 'unavailable',
        message: 'Controles de IA indisponíveis',
        certainty: 'rejected',
        attempts: [],
      }
    const needsPrice = AI_BILLED_USES.has(request.use) || request.priceCaps !== undefined
    const { plans, skips } = await this.plan(settings, request.use, {
      credentialKey: request.credential?.apiKey,
      priceCaps: request.priceCaps,
      needsPrice,
      pin: request.pin,
    })
    const attempts: AiAttempt[] = skips.map((s) => skippedAttempt(s.skip))
    // The structured output schema is also sent to the model, not just the message history.
    const inputBytes = Buffer.byteLength(
      JSON.stringify({ messages: request.messages, output: request.output }),
      'utf8',
    )

    let ranOutOfTime = false
    for (const plan of plans) {
      const remaining = Math.min(
        deadline - this.now().getTime(),
        request.timeoutMs - (performance.now() - monotonicStarted),
      )
      if (remaining < MIN_LINK_MS || signal?.aborted) {
        ranOutOfTime = true
        break
      }
      const { link, price } = plan
      // Estimativa para o teto: tokens de entrada aproximados + todo o teto de saída.
      const capPrice =
        price ??
        (request.priceCaps
          ? { input: request.priceCaps.prompt, output: request.priceCaps.completion }
          : undefined)
      const estimateMicro = capPrice
        ? costMicroUsd(capPrice, estimateTokens(inputBytes), request.maxOutputTokens)
        : 0

      const reservation = await this.reserve({
        use: request.use,
        consumer,
        funding: plan.funding,
        provider: link.provider,
        model: link.model,
        estimateMicroUsd: estimateMicro,
        ...this.limitFor(settings, link.provider),
        ...(plan.funding === 'family' ? { limitMicroUsd: null } : {}),
        expiresAt: new Date(this.now().getTime() + remaining + RESERVATION_GRACE_MS),
      })
      if (!reservation.reserved) {
        attempts.push(skippedAttempt({ link, reason: reservation.reason }))
        continue
      }

      const dispatchRemaining = Math.min(
        deadline - this.now().getTime(),
        request.timeoutMs - (performance.now() - monotonicStarted),
      )
      if (dispatchRemaining < MIN_LINK_MS || signal?.aborted) {
        await this.settle(reservation.callId, {
          status: 'rejected',
          actualMicroUsd: 0,
          estimated: false,
          inputTokens: null,
          outputTokens: null,
          generationId: null,
          reason: 'timeout',
          durationMs: 0,
        })
        attempts.push(skippedAttempt({ link, reason: 'timeout' }))
        break
      }

      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), dispatchRemaining)
      const onAbort = () => controller.abort()
      signal?.addEventListener('abort', onAbort, { once: true })
      const linkStart = this.now().getTime()
      let outcome: Awaited<ReturnType<ProviderGateway['generate']>>
      try {
        outcome = await this.deps.gateway.generate({
          provider: link.provider,
          model: link.model,
          apiKey: plan.apiKey,
          messages: request.messages,
          output: request.output,
          maxOutputTokens: request.maxOutputTokens,
          temperature: request.temperature,
          priceCaps: link.provider === 'openrouter' ? request.priceCaps : undefined,
          signal: controller.signal,
        })
      } catch {
        // An exception after dispatch is never proof of non-billing.
        outcome = { kind: 'error', reason: 'unavailable', certainty: 'uncertain' }
      } finally {
        clearTimeout(timer)
        signal?.removeEventListener('abort', onAbort)
      }
      const ms = this.now().getTime() - linkStart

      if (outcome.kind === 'ok') {
        const computed =
          outcome.reportedCostUsd !== null
            ? usdToMicro(outcome.reportedCostUsd)
            : price && outcome.inputTokens !== null && outcome.outputTokens !== null
              ? costMicroUsd(price, outcome.inputTokens, outcome.outputTokens)
              : null
        const estimated = outcome.reportedCostUsd === null && computed !== null
        const certainty = computed === null ? 'uncertain' : 'confirmed'
        await this.settle(reservation.callId, {
          status: certainty,
          actualMicroUsd: computed,
          estimated,
          inputTokens: outcome.inputTokens,
          outputTokens: outcome.outputTokens,
          generationId: outcome.generationId,
          reason: null,
          durationMs: ms,
        })
        const attempt: AiAttempt = {
          provider: link.provider,
          model: link.model,
          outcome: 'completed',
          reason: null,
          certainty,
          costUsd: computed === null ? null : microToUsd(computed),
          estimated,
          inputTokens: outcome.inputTokens,
          outputTokens: outcome.outputTokens,
          generationId: outcome.generationId,
          durationMs: ms,
        }
        attempts.push(attempt)
        this.log(request.use, consumer, attempt)
        return {
          ok: true,
          text: outcome.text,
          provider: link.provider,
          model: link.model,
          generationId: outcome.generationId,
          inputTokens: outcome.inputTokens,
          outputTokens: outcome.outputTokens,
          costUsd: attempt.costUsd,
          certainty,
          attempts,
        }
      }

      await this.settle(reservation.callId, {
        status: outcome.certainty,
        actualMicroUsd: outcome.certainty === 'rejected' ? 0 : null,
        estimated: false,
        inputTokens: null,
        outputTokens: null,
        generationId: null,
        reason: outcome.reason,
        durationMs: ms,
      })
      const attempt = failedAttempt(link, outcome, estimateMicro, ms)
      attempts.push(attempt)
      this.log(request.use, consumer, attempt)
      if (plan.funding === 'platform' && PAUSE_REASONS.has(outcome.reason))
        await this.pause(link.provider, outcome.reason as 'quota' | 'auth')

      if (outcome.reason === 'invalid_request')
        return {
          ok: false,
          kind: 'invalid_request',
          message: 'O pedido foi recusado pelo fornecedor de IA',
          certainty: attempts.some((a) => a.certainty === 'uncertain') ? 'uncertain' : 'rejected',
          attempts,
        }
      if (outcome.certainty === 'uncertain' && !request.fallbackOnUncertain) break
    }

    const final = finalFailure(attempts, ranOutOfTime)
    return {
      ok: false,
      kind: final.kind,
      message:
        final.kind === 'not_configured'
          ? 'Nenhum fornecedor de IA configurado para este uso'
          : 'A IA está indisponível no momento',
      certainty: final.certainty,
      attempts,
    }
  }

  async transcribe(
    request: AiTranscribeRequestParsed,
    consumer: string,
    signal?: AbortSignal,
  ): Promise<AiTranscribeResult> {
    const started = this.now().getTime()
    const monotonicStarted = performance.now()
    const deadline = started + request.timeoutMs
    const settings = await this.currentSettings()
    if (!settings)
      return {
        ok: false,
        kind: 'unavailable',
        message: 'Controles de IA indisponíveis',
        attempts: [],
      }
    const { plans, skips } = await this.plan(settings, 'voice', { needsPrice: false })
    const attempts: AiAttempt[] = skips.map((s) => skippedAttempt(s.skip))
    const audio = Buffer.from(request.audioBase64, 'base64')
    const estimatedSeconds = audio.byteLength / AUDIO_BYTES_PER_SECOND
    let first = true

    let ranOutOfTime = false
    for (const plan of plans) {
      const remaining = Math.min(
        deadline - this.now().getTime(),
        request.timeoutMs - (performance.now() - monotonicStarted),
      )
      if (remaining < MIN_LINK_MS || signal?.aborted) {
        ranOutOfTime = true
        break
      }
      const { link, price } = plan
      if (!TRANSCRIBE_PROVIDERS.has(link.provider)) {
        // A Anthropic não transcreve: um elo dela na fila da voz é pulado, não encerra a fila.
        attempts.push(skippedAttempt({ link, reason: 'invalid_request' }))
        continue
      }
      if (
        settings.providers[link.provider].monthlyLimitUsd !== null &&
        price?.perMinute === undefined
      ) {
        attempts.push(skippedAttempt({ link, reason: 'no_price' }))
        continue
      }
      const estimateMicro =
        price?.perMinute !== undefined
          ? Math.ceil((estimatedSeconds / 60) * price.perMinute * 1_000_000)
          : 0
      const reservation = await this.reserve({
        use: 'voice',
        consumer,
        funding: 'platform',
        provider: link.provider,
        model: link.model,
        estimateMicroUsd: estimateMicro,
        ...this.limitFor(settings, link.provider),
        expiresAt: new Date(this.now().getTime() + remaining + RESERVATION_GRACE_MS),
      })
      if (!reservation.reserved) {
        attempts.push(skippedAttempt({ link, reason: reservation.reason }))
        continue
      }
      const dispatchRemaining = Math.min(
        deadline - this.now().getTime(),
        request.timeoutMs - (performance.now() - monotonicStarted),
      )
      if (dispatchRemaining < MIN_LINK_MS || signal?.aborted) {
        await this.settle(reservation.callId, {
          status: 'rejected',
          actualMicroUsd: 0,
          estimated: false,
          inputTokens: null,
          outputTokens: null,
          generationId: null,
          reason: 'timeout',
          durationMs: 0,
        })
        attempts.push(skippedAttempt({ link, reason: 'timeout' }))
        break
      }
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), Math.min(dispatchRemaining, 20_000))
      const onAbort = () => controller.abort()
      signal?.addEventListener('abort', onAbort, { once: true })
      const linkStart = this.now().getTime()
      let outcome: Awaited<ReturnType<ProviderGateway['transcribe']>>
      try {
        outcome = await this.deps.gateway.transcribe({
          provider: link.provider,
          model: link.model,
          apiKey: plan.apiKey,
          audio,
          format: request.format,
          language: request.language,
          // O 1º modelo recebe o vocabulário em `keywords`; as reservas, no texto do prompt.
          prompt: first ? request.prompt : (request.fallbackPrompt ?? request.prompt),
          keywords: first ? request.keywords : undefined,
          signal: controller.signal,
        })
      } catch {
        outcome = { kind: 'error', reason: 'unavailable', certainty: 'uncertain' }
      } finally {
        clearTimeout(timer)
        signal?.removeEventListener('abort', onAbort)
      }
      first = false
      const ms = this.now().getTime() - linkStart

      if (outcome.kind === 'ok') {
        const reported = outcome.reportedCostUsd
        const reportedMicro =
          typeof reported === 'number' &&
          Number.isFinite(reported) &&
          reported >= 0 &&
          Number.isSafeInteger(Math.ceil(reported * 1_000_000))
            ? usdToMicro(reported)
            : null
        const duration = outcome.durationSeconds
        const estimatedUsd =
          typeof duration === 'number' &&
          Number.isFinite(duration) &&
          duration >= 0 &&
          price?.perMinute !== undefined
            ? (duration / 60) * price.perMinute
            : null
        const computed =
          reportedMicro ??
          (estimatedUsd !== null &&
          Number.isFinite(estimatedUsd) &&
          estimatedUsd >= 0 &&
          Number.isSafeInteger(Math.ceil(estimatedUsd * 1_000_000))
            ? usdToMicro(estimatedUsd)
            : null)
        const estimated = reportedMicro === null && computed !== null
        await this.settle(reservation.callId, {
          status: computed === null ? 'uncertain' : 'confirmed',
          actualMicroUsd: computed,
          estimated,
          inputTokens: null,
          outputTokens: null,
          generationId: null,
          reason: null,
          durationMs: ms,
        })
        const attempt: AiAttempt = {
          provider: link.provider,
          model: link.model,
          outcome: 'completed',
          reason: null,
          certainty: computed === null ? 'uncertain' : 'confirmed',
          costUsd: computed === null ? null : microToUsd(computed),
          estimated,
          inputTokens: null,
          outputTokens: null,
          generationId: null,
          durationMs: ms,
        }
        attempts.push(attempt)
        this.log('voice', consumer, attempt)
        return {
          ok: true,
          text: outcome.text,
          provider: link.provider,
          model: link.model,
          costUsd: attempt.costUsd,
          attempts,
        }
      }

      await this.settle(reservation.callId, {
        status: outcome.certainty,
        actualMicroUsd: outcome.certainty === 'rejected' ? 0 : null,
        estimated: false,
        inputTokens: null,
        outputTokens: null,
        generationId: null,
        reason: outcome.reason,
        durationMs: ms,
      })
      const attempt = failedAttempt(link, outcome, estimateMicro, ms)
      attempts.push(attempt)
      this.log('voice', consumer, attempt)
      if (outcome.reason === 'invalid_request')
        return {
          ok: false,
          kind: 'invalid_request',
          message: 'O pedido foi recusado pelo fornecedor de IA',
          attempts,
        }
      if (PAUSE_REASONS.has(outcome.reason))
        await this.pause(link.provider, outcome.reason as 'quota' | 'auth')
    }

    const final = finalFailure(attempts, ranOutOfTime)
    return {
      ok: false,
      kind: final.kind,
      message:
        final.kind === 'not_configured'
          ? 'Transcrição não configurada'
          : 'Transcrição indisponível',
      attempts,
    }
  }

  async lookupGeneration(request: AiGenerationLookupRequest): Promise<AiGenerationLookupResult> {
    const apiKey = request.apiKey ?? this.deps.apiKey('openrouter')
    if (!apiKey) return { found: false }
    return this.deps.gateway.lookupGeneration(request.generationId, apiKey)
  }

  /**
   * Fila configurada de cada uso (com chave e ligado). Não tira o fornecedor em pausa: a fila é a
   * identidade que o piloto do helpdesk confere, e uma pausa de 30 min não a muda.
   */
  async status(): Promise<AiStatusView> {
    const { settings } = await this.deps.settings.current()
    const chains = this.deps.settings.usableChains(settings)
    const uses = Object.fromEntries(
      AI_USES.map((use) => [
        use,
        {
          configured: chains[use].length > 0,
          chain: chains[use].map((l) => `${l.provider}:${l.model}`),
        },
      ]),
    ) as AiStatusView['uses']
    return { uses }
  }

  private async currentSettings(): Promise<AiSettings | null> {
    try {
      return (await this.deps.settings.current()).settings
    } catch (error) {
      this.deps.logger.error('ai.settings_unavailable', {
        kind: error instanceof Error ? error.name : 'unknown',
      })
      return null
    }
  }

  /** No dispatch without its durable reservation, even while the database is unavailable. */
  private async reserve(
    input: Parameters<CallLedger['reserve']>[0],
  ): Promise<
    { reserved: true; callId: string } | { reserved: false; reason: 'ceiling' | 'unavailable' }
  > {
    try {
      const result = await this.deps.ledger.reserve(input)
      return result.reserved ? result : { reserved: false, reason: 'ceiling' }
    } catch (error) {
      this.deps.logger.error('ai.reserve_failed', {
        provider: input.provider,
        kind: error instanceof Error ? error.name : 'unknown',
      })
      return { reserved: false, reason: 'unavailable' }
    }
  }

  private async settle(
    callId: string | null,
    input: Omit<Parameters<CallLedger['settle']>[0], 'callId'>,
  ): Promise<void> {
    if (!callId) return
    try {
      await this.deps.ledger.settle({ callId, ...input })
    } catch (error) {
      // O contador falhar não pode apagar uma resposta que a pessoa já recebeu: a reserva expira
      // sozinha e passa a contar como incerta.
      this.deps.logger.error('ai.settle_failed', {
        callId,
        kind: error instanceof Error ? error.name : 'unknown',
      })
    }
  }

  private log(use: AiUse, consumer: string, attempt: AiAttempt): void {
    // Nunca o conteúdo: só o caminho, o motivo e o custo.
    this.deps.logger.info('ai.call', {
      use,
      consumer,
      provider: attempt.provider,
      model: attempt.model,
      outcome: attempt.outcome,
      reason: attempt.reason,
      certainty: attempt.certainty,
      costUsd: attempt.costUsd,
      durationMs: attempt.durationMs,
    })
  }
}

import { isPlannedPauseResponse, PLANNED_PAUSE_HEADER } from '@sistemazero/core/http'
import { redactHeaders } from '../../../infrastructure/proxy/header-rules'
import type { RateLimiter } from '../../rate-limit/rate-limiter'
import { telemetryRequestId } from '../route-telemetry'
import type { Stage } from '../stage.port'

/** Coletor de métricas (estruturalmente satisfeito pela MetricsRegistry). */
export interface MetricsRecorder {
  record(status: number, latencyMs: number): void
  /** A recusa de propósito de um upstream (pausa planejada; no Multiplayer, a capacidade cheia). */
  recordPlannedPause?(marker: string): void
}

/**
 * Finalizer: injeta X-Request-Id e headers RateLimit-*, refunda o contador em
 * respostas 5xx (não penaliza o cliente por falha do upstream), registra métricas
 * e emite o access log. Com `debugHeaders` (ligado quando `LOG_LEVEL=debug`),
 * loga também os headers de request/upstream/response com os sensíveis redigidos.
 */
export function createFinalizeStage(
  rateLimiter: RateLimiter,
  metrics?: MetricsRecorder,
  debugHeaders = false,
): Stage {
  return {
    name: 'finalize',
    async run(ctx) {
      ctx.responseHeaders.set('x-request-id', telemetryRequestId(ctx))

      if (ctx.rateLimit) {
        ctx.responseHeaders.set('ratelimit-limit', String(ctx.rateLimit.limit))
        ctx.responseHeaders.set('ratelimit-remaining', String(ctx.rateLimit.remaining))
        ctx.responseHeaders.set(
          'ratelimit-reset',
          String(Math.max(0, Math.ceil((ctx.rateLimit.resetMs - Date.now()) / 1000))),
        )
      }

      const status = ctx.response?.status ?? 500
      // O refund vale também para a pausa planejada (503 de propósito): a nova tentativa do
      // cliente depois do `retry-after` não gasta a cota dele.
      if (ctx.rateLimit && status >= 500) {
        await rateLimiter.refund(ctx.rateLimit.key, ctx.rateLimit.resetMs)
      }

      const latencyMs = Date.now() - ctx.startedAt
      metrics?.record(status, latencyMs)

      // 5xx aflora em queries `level>=error`; 4xx fica em `info` (evita spam de
      // `warn` sob ataque/429). O detalhe do erro está nos eventos dedicados. A pausa
      // planejada (virada das criações, lote V1) é um 503 esperado: fica em `warn`.
      const plannedPause = ctx.response ? isPlannedPauseResponse(ctx.response) : false
      if (plannedPause && ctx.response)
        metrics?.recordPlannedPause?.(ctx.response.headers.get(PLANNED_PAUSE_HEADER) ?? '')
      const level = plannedPause ? 'warn' : status >= 500 ? 'error' : 'info'
      ctx.logger[level]('gateway.access', {
        requestId: ctx.requestId,
        traceId: ctx.traceId,
        method: ctx.method,
        path: ctx.url.pathname,
        route: ctx.route?.route.id,
        service: ctx.route?.route.service,
        version: ctx.requestedVersion,
        principal: ctx.principal?.subject,
        clientIp: ctx.clientIp,
        userAgent: ctx.request.headers.get('user-agent') ?? undefined,
        target: ctx.upstreamTarget,
        attempts: ctx.attempts,
        status,
        latencyMs,
      })

      if (debugHeaders && ctx.route?.route.telemetry !== 'protected') {
        ctx.logger.debug('gateway.headers', {
          requestId: ctx.requestId,
          request: redactHeaders(ctx.request.headers),
          upstream: redactHeaders(ctx.upstreamHeaders),
          response: ctx.response ? redactHeaders(ctx.response.headers) : undefined,
        })
      }
      return undefined
    },
  }
}

import * as Sentry from '@sentry/bun'
import type { Logger } from '@sistemazero/core/logging'
import { MULTIPLAYER_SOCKET_PATH_PREFIX } from '../config/multiplayer-routes'

export interface SentryOptions {
  /** Ausente = Sentry desligado (dev/local). */
  dsn?: string
  environment: string
  /** Commit do deploy (Railway injeta `RAILWAY_GIT_COMMIT_SHA`) — vira o release. */
  release?: string
}

/**
 * Inicializa o Sentry (erros apenas — sem tracing/logs por enquanto). Sem DSN é
 * no-op: todas as chamadas `Sentry.capture*` viram no-op seguro. Espelha o
 * padrão do payments/auth/members, com a política de espelho ADAPTADA À BORDA
 * (ver `withSentryMirror`).
 */
export function initSentry(opts: SentryOptions): boolean {
  if (!opts.dsn) return false
  Sentry.init({
    dsn: opts.dsn,
    environment: opts.environment,
    release: opts.release,
    // BORDA pública: nunca anexar headers/IP/cookies por default — o access log
    // já carrega clientIp/userAgent por convenção própria; o Sentry não pode
    // virar o vazamento (credenciais de borda, identity headers com PII).
    sendDefaultPii: false,
    tracesSampleRate: 0,
    beforeSend: protectedGatewayEvent,
  })
  return true
}

/**
 * Evento de um pedido do socket do Multiplayer (MP-20): a URL leva o bilhete de upgrade na query.
 * Sai sempre como evento protegido (mínimo), venha de onde vier a captura.
 */
function isSocketEvent(event: Sentry.ErrorEvent): boolean {
  const url = event.request?.url
  const query = event.request?.query_string
  let path = ''
  try {
    path = url ? new URL(url, 'http://gateway.local').pathname : ''
  } catch {
    return true
  }
  return (
    path.startsWith(`${MULTIPLAYER_SOCKET_PATH_PREFIX}/`) ||
    (typeof url === 'string' && /[?&]ticket=/.test(url)) ||
    (typeof query === 'string' && /(^|&)ticket=/.test(query)) ||
    (Array.isArray(query) && query.some(([name]) => name === 'ticket')) ||
    (typeof query === 'object' && query !== null && !Array.isArray(query) && 'ticket' in query)
  )
}

/** Última fronteira do SDK: integrações podem anexar request/user/breadcrumbs após a captura. */
export function protectedGatewayEvent(event: Sentry.ErrorEvent): Sentry.ErrorEvent {
  if (event.tags?.['gateway.telemetry'] !== 'protected' && !isSocketEvent(event)) return event
  const data = event.contexts?.event
  const safe = {
    route: typeof data?.route === 'string' ? data.route : undefined,
    method: typeof data?.method === 'string' ? data.method : undefined,
    status: typeof data?.status === 'number' ? data.status : undefined,
    latencyMs: typeof data?.latencyMs === 'number' ? data.latencyMs : undefined,
    requestId:
      typeof data?.requestId === 'string' && /^[0-9a-f]{8}-[0-9a-f-]{27}$/.test(data.requestId)
        ? data.requestId
        : undefined,
  }
  return {
    type: event.type,
    event_id: event.event_id,
    timestamp: event.timestamp,
    level: event.level,
    platform: event.platform,
    environment: event.environment,
    release: event.release,
    message: 'gateway.protected',
    fingerprint: ['gateway.protected', String(safe.route ?? 'unknown'), String(safe.status ?? 0)],
    contexts: { event: safe },
  }
}

/** Aguarda o envio dos eventos pendentes (chamar no shutdown, best-effort). */
export async function flushSentry(timeoutMs = 2000): Promise<void> {
  await Sentry.flush(timeoutMs).catch(() => {})
}

/**
 * Eventos já capturados como EXCEÇÃO (com stack) em outro ponto (error-handler /
 * process handlers do index.ts) — espelhar a linha de log correspondente
 * duplicaria o evento no Sentry.
 */
const MIRROR_SKIP = new Set([
  'gateway.unhandled',
  'app.unhandled_rejection',
  'app.uncaught_exception',
  'app.boot_failed',
])

/** Assinatura injetável p/ teste (default = captureMessage com fingerprint). */
export type ErrorEventCapture = (
  message: string,
  fingerprint: string[],
  context?: Record<string, unknown>,
) => void

/**
 * Decorator do `Logger`: espelha logs de nível ERROR para o Sentry como evento,
 * com a política da BORDA para o access log:
 *
 *  - `gateway.access` com **status 500** NÃO é espelhado: ou é bug NOSSO (já
 *    espelhado por `pipeline.stage_failed`/capturado em `gateway.unhandled`) ou
 *    é um 500 do UPSTREAM repassado — que já está no Sentry do próprio serviço
 *    (correlacione pelo requestId). Espelhar duplicaria sem informação nova.
 *  - `gateway.access` com **502/503/504** É espelhado: upstream inalcançável/
 *    timeout/circuito aberto é o sinal que SÓ a borda enxerga (o Sentry do
 *    upstream é cego exatamente quando ele está fora). Fingerprint por
 *    rota+status — uma issue por rota/sintoma, não uma avalanche por request.
 *  - Demais ERRORs (`pipeline.stage_failed`, `gateway.rate_limit_unavailable`
 *    promovido, etc.): fingerprint pelo nome do evento (padrão do monorepo).
 *
 * Observabilidade NUNCA derruba o caminho principal (capture em try/catch).
 */
export function withSentryMirror(
  inner: Logger,
  capture: ErrorEventCapture = captureErrorEvent,
): Logger {
  return {
    debug: (m, c) => inner.debug(m, c),
    info: (m, c) => inner.info(m, c),
    warn: (m, c) => inner.warn(m, c),
    error: (m, c) => {
      inner.error(m, c)
      if (MIRROR_SKIP.has(m)) return
      try {
        if (m === 'gateway.access') {
          const status = typeof c?.status === 'number' ? c.status : 0
          if (status === 500) return // dup: bug nosso ou 500 do upstream (ver doc acima)
          const route = typeof c?.route === 'string' ? c.route : (c?.path ?? 'unknown')
          capture(m, [m, String(route), String(status)], c)
          return
        }
        capture(m, [m], c)
      } catch {
        // nunca propagar falha de observabilidade
      }
    },
  }
}

function captureErrorEvent(
  message: string,
  fingerprint: string[],
  context?: Record<string, unknown>,
): void {
  Sentry.withScope((scope) => {
    scope.setLevel('error')
    if (message === 'gateway.protected') scope.setTag('gateway.telemetry', 'protected')
    scope.setFingerprint(fingerprint)
    if (context) scope.setContext('event', context)
    Sentry.captureMessage(message)
  })
}

import type {
  LoadBalancer,
  UpstreamTarget,
} from '../../../domain/load-balancing/load-balancer.port'
import { resolveVersionMapping } from '../../../domain/versioning/version'
import type {
  ServiceConfig,
  StickyConfig,
} from '../../../infrastructure/config/gateway-config.schema'
import { sanitizeRequestHeaders } from '../../../infrastructure/proxy/header-rules'
import type { ProxyEngine } from '../../../infrastructure/proxy/proxy-engine'
import { bufferRequestBody } from '../../../infrastructure/proxy/request-body'
import { upstreamErrorResponse } from '../../../infrastructure/proxy/upstream-error'
import { errorResponse } from '../responses'
import { telemetryRequestId } from '../route-telemetry'
import type { GatewayContext, Stage } from '../stage.port'

/** Deriva a chave de afinidade (sticky) conforme a config da rota. */
function stickyKeyFor(sticky: StickyConfig | undefined, ctx: GatewayContext): string | undefined {
  if (!sticky) return undefined
  if (sticky.by === 'principal') return ctx.principal?.subject ?? ctx.clientIp
  if (sticky.by === 'header')
    return sticky.header ? (ctx.request.headers.get(sticky.header) ?? undefined) : undefined
  return ctx.clientIp
}

export interface ProxyStageDeps {
  engine: ProxyEngine
  getService: (name: string) => ServiceConfig
  getTargets: (service: string, group: string) => readonly UpstreamTarget[]
  getLoadBalancer: (routeId: string) => LoadBalancer
  via: string
  /** Teto GLOBAL do corpo (o `MAX_REQUEST_BODY_BYTES`); a rota pode afinar com `maxBodyBytes`. */
  maxBodyBytes: number
}

/**
 * Stage terminal (Proxy): resolve destinos do grupo de upstream (considerando o
 * mapeamento de versão), monta os headers de saída (X-Forwarded-*, remove
 * hop-by-hop) e delega ao ProxyEngine (LB → breaker → retry → stream).
 *
 * O corpo de ENTRADA em stream é lido inteiro antes (com o teto da rota): o `fetch` do Bun
 * 1.3.11 com corpo em stream devolve a conexão keep-alive ao pool sem terminar o corpo quando o
 * upstream responde antes de lê-lo, e o pedido seguinte nela volta 400 (ver `request-body.ts`).
 * A RESPOSTA continua em stream.
 */
export function createProxyStage(deps: ProxyStageDeps): Stage {
  return {
    name: 'proxy',
    async run(ctx) {
      const match = ctx.route
      if (!match) return undefined
      const route = match.route
      const service = deps.getService(route.service)

      const mapping = resolveVersionMapping(route.versions, ctx.requestedVersion)
      const group = mapping?.upstreamGroup ?? route.upstreamGroup
      const targets = deps.getTargets(route.service, group)

      const headers = sanitizeRequestHeaders(ctx.upstreamHeaders, {
        clientIp: ctx.clientIp,
        proto: ctx.url.protocol.replace(/:$/, ''),
        host: ctx.url.host,
        requestId: telemetryRequestId(ctx),
        via: deps.via,
        traceparent: ctx.traceparent,
      })

      let body = ctx.upstreamBody
      if (body instanceof ReadableStream) {
        const read = await bufferRequestBody(body)
        if (read.kind === 'failed') {
          if (ctx.request.signal.aborted)
            return upstreamErrorResponse('client_closed', telemetryRequestId(ctx))
          return errorResponse(400, 'BAD_REQUEST', 'Corpo da requisição inválido')
        }
        body = read.body
        ctx.upstreamBody = body
      }

      // Auditoria e assinatura podem já ter lido o corpo como texto. O limite é em bytes
      // nos dois caminhos, mesmo quando o cliente não declarou Content-Length.
      const size = typeof body === 'string' ? Buffer.byteLength(body) : (body?.byteLength ?? 0)
      if (size > (route.maxBodyBytes ?? deps.maxBodyBytes))
        return errorResponse(
          413,
          'PAYLOAD_TOO_LARGE',
          'Corpo da requisição excede o limite permitido',
        )

      const result = await deps.engine.proxy({
        logger: ctx.logger,
        serviceId: route.service,
        targets,
        lb: deps.getLoadBalancer(route.id),
        stickyKey: stickyKeyFor(route.sticky, ctx),
        method: ctx.method,
        path: ctx.upstreamPath,
        headers,
        // String (HMAC/re-assinatura) ou bytes lidos acima: nunca stream (ver o comentário da stage).
        body,
        signal: ctx.request.signal,
        timeoutMs: route.timeoutMs ?? service.timeoutMs,
        retry: {
          maxRetries: route.retries ?? service.retry.maxRetries,
          baseDelayMs: service.retry.baseDelayMs,
          maxDelayMs: service.retry.maxDelayMs,
          perTryTimeoutMs: service.retry.perTryTimeoutMs,
          budgetMs: service.retry.budgetMs,
        },
        requestId: telemetryRequestId(ctx),
      })
      ctx.upstreamTarget = result.targetId
      ctx.attempts = result.attempts
      ctx.response = result.response
      return result.response
    },
  }
}

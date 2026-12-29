import { randomUUID } from 'node:crypto'
import type { Logger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { resolveClientIp } from '../../application/pipeline/context'
import { errorResponse } from '../../application/pipeline/responses'
import type { ClientSocketHandlers, SocketTransport } from '../../domain/ws/socket-transport.port'
import type { Env } from '../../infrastructure/config/env'
import type { SocketRouteConfig } from '../../infrastructure/config/gateway-config.schema'

export interface SocketRoutesDeps {
  env: Pick<Env, 'TRUST_PROXY' | 'TRUSTED_PROXY_HOPS'>
  sockets: readonly SocketRouteConfig[]
  transport: SocketTransport
  logger: Logger
  /** Desligamento em curso (dreno): nenhum upgrade novo. */
  getDraining: () => boolean
}

/**
 * As rotas de socket (MP-20), registradas ANTES do catch-all HTTP: o pipeline de proxy nunca
 * responde por elas. Um GET sem upgrade recebe 426 (não existe fallback HTTP); o upgrade passa pelo
 * `SocketTransport`, e qualquer recusa sai como JSON antes do handshake.
 */
export function socketRoutes(deps: SocketRoutesDeps) {
  const app = new Elysia({ name: 'gateway-sockets' })
  for (const route of deps.sockets) {
    app.get(`${route.pathPrefix}/*`, async ({ request, server }) => {
      const isUpgrade = request.headers.get('upgrade')?.toLowerCase() === 'websocket'
      if (!isUpgrade || !server)
        return errorResponse(426, 'UPGRADE_REQUIRED', 'Esta rota só aceita WebSocket', {
          upgrade: 'websocket',
        })
      if (deps.getDraining())
        return errorResponse(503, 'SERVICE_UNAVAILABLE', 'Borda em desligamento')
      const clientIp = resolveClientIp(
        server.requestIP(request)?.address ?? '',
        request.headers,
        deps.env.TRUST_PROXY,
        deps.env.TRUSTED_PROXY_HOPS,
      )
      const requestId = randomUUID()
      let result: Awaited<ReturnType<SocketTransport['upgrade']>>
      try {
        result = await deps.transport.upgrade(
          {
            requestId,
            clientIp,
            request,
            url: new URL(request.url),
            accept: (handlers: ClientSocketHandlers) => server.upgrade(request, { data: handlers }),
          },
          route,
        )
      } catch (error) {
        // Nunca sobe ao `onError` global: lá o evento levaria a URL (com o bilhete) ao Sentry.
        deps.logger.error('gateway.socket_failed', {
          route: route.id,
          requestId,
          error: error instanceof Error ? error.name : 'unknown',
        })
        return errorResponse(503, 'SERVICE_UNAVAILABLE', 'Serviço indisponível')
      }
      if (result.kind === 'upgraded') return undefined
      return errorResponse(
        result.status,
        result.code,
        result.message,
        result.retryAfterSeconds ? { 'retry-after': String(result.retryAfterSeconds) } : {},
      )
    })
  }
  return app
}

import { randomUUID } from 'node:crypto'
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
      const clientIp = resolveClientIp(
        server.requestIP(request)?.address ?? '',
        request.headers,
        deps.env.TRUST_PROXY,
        deps.env.TRUSTED_PROXY_HOPS,
      )
      const result = await deps.transport.upgrade(
        {
          requestId: randomUUID(),
          clientIp,
          request,
          url: new URL(request.url),
          accept: (handlers: ClientSocketHandlers) => server.upgrade(request, { data: handlers }),
        },
        route,
      )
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

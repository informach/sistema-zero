import { isIP } from 'node:net'
import type { Logger } from '@sistemazero/core/logging'
import type { UpgradeTicketClaims } from '../../application/multiplayer/upgrade-ticket'
import type { UpstreamTarget } from '../../domain/load-balancing/load-balancer.port'
import type { SocketRouteConfig } from '../config/gateway-config.schema'

/** Prazo da pergunta "onde está o dono desta sala" (como o do limitador: recusa, nunca pendura). */
const RESOLVE_TIMEOUT_MS = 2_000
const MAX_RESPONSE_BYTES = 4 * 1024

export type NodeDestination =
  | { readonly ok: true; readonly baseUrl: string }
  | {
      readonly ok: false
      readonly status: number
      readonly code: string
      readonly message: string
    }

const unavailable: NodeDestination = {
  ok: false,
  status: 503,
  code: 'SERVICE_UNAVAILABLE',
  message: 'Serviço indisponível',
}

function ipv4Private(host: string, allowLoopback: boolean): boolean {
  const [a = -1, b = -1] = host.split('.').map(Number)
  if (a === 127) return allowLoopback
  return (
    a === 10 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  )
}

/**
 * O endereço de um nó, como o serviço o devolve, só vale como `http://<IP privado>:<porta>`: nada de
 * nome de host (DNS no caminho do socket), caminho, credencial ou consulta. Loopback só fora da
 * produção. A mesma régua do registro do serviço (`trustedNodeAddress`): defesa em profundidade
 * contra uma resposta que tentasse levar a borda para fora da rede privada.
 */
export function trustedNodeBaseUrl(raw: unknown, allowLoopback: boolean): string | null {
  if (typeof raw !== 'string' || raw.length > 128) return null
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }
  const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase()
  const family = isIP(host)
  const privateHost =
    family === 4
      ? ipv4Private(host, allowLoopback)
      : family === 6 && (host === '::1' ? allowLoopback : /^f[cd][0-9a-f]{0,2}:/.test(host))
  if (
    url.protocol !== 'http:' ||
    !url.port ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== '/' ||
    !privateHost
  )
    return null
  return url.origin
}

/**
 * Pergunta ao serviço de salas (qualquer réplica, pelo upstream da rota) onde está o processo dono
 * da sala do bilhete (6.6, MP-24). O serviço confere o banco (dono e geração) e o registro
 * assinado dos nós. A resposta só circula entre a borda e o serviço; o visitante nunca vê endereço.
 * Qualquer falha recusa o upgrade (falha fechada): sem rota velha guardada, sem tentar outra
 * réplica ao acaso.
 */
export function createMultiplayerNodeResolver(deps: {
  getTargets(service: string, group: string): readonly UpstreamTarget[]
  allowLoopback: boolean
  logger: Logger
  timeoutMs?: number
}) {
  return async function resolveNode(
    route: SocketRouteConfig,
    claims: UpgradeTicketClaims,
    requestId: string,
  ): Promise<NodeDestination> {
    const target = deps.getTargets(route.service, route.upstreamGroup)[0]
    if (!target) return unavailable
    const refused = (reason: string, status = 503, code = 'SERVICE_UNAVAILABLE') => {
      deps.logger.info('gateway.socket_route_refused', { route: route.id, requestId, reason })
      return { ok: false as const, status, code, message: 'Serviço indisponível' }
    }
    let response: Response
    try {
      response = await fetch(`${target.baseUrl.replace(/\/$/, '')}/internal/v1/socket-route`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-internal-token': route.internalToken },
        body: JSON.stringify({ binding: claims.node, roomId: claims.room, generation: claims.gen }),
        redirect: 'error',
        signal: AbortSignal.timeout(deps.timeoutMs ?? RESOLVE_TIMEOUT_MS),
      })
    } catch (error) {
      return refused(error instanceof Error ? `resolve-${error.name}` : 'resolve-failed')
    }
    let body: unknown = null
    try {
      const text = await response.text()
      if (text.length <= MAX_RESPONSE_BYTES) body = JSON.parse(text)
    } catch {
      body = null
    }
    const record = (value: unknown): value is Record<string, unknown> =>
      typeof value === 'object' && value !== null && !Array.isArray(value)
    if (!response.ok) {
      const reason =
        record(body) && record(body.error) && typeof body.error.reason === 'string'
          ? body.error.reason.slice(0, 64)
          : `status-${response.status}`
      // Geração velha ou sala que mudou de dono: o cliente pede admissão nova (bilhete novo).
      return response.status === 409 ? refused(reason, 409, 'STALE_GENERATION') : refused(reason)
    }
    if (record(body) && body.self === true) return { ok: true, baseUrl: target.baseUrl }
    const baseUrl =
      record(body) && record(body.route)
        ? trustedNodeBaseUrl(body.route.address, deps.allowLoopback)
        : null
    if (!baseUrl) return refused('route-not-allowed')
    return { ok: true, baseUrl }
  }
}

export type MultiplayerNodeResolver = ReturnType<typeof createMultiplayerNodeResolver>

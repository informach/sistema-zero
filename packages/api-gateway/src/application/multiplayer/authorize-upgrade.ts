import { type KeyRing, parseKeyRing } from '@sistemazero/core/multiplayer/key-ring'
import type { SocketRouteConfig } from '../../infrastructure/config/gateway-config.schema'
import type { RateLimiter } from '../rate-limit/rate-limiter'
import {
  OPAQUE_ID,
  signUpgradeProof,
  UPGRADE_PROOF_HEADERS,
  type UpgradeTicketClaims,
  verifyUpgradeTicket,
} from './upgrade-ticket'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const MINUTE_MS = 60_000

export type UpgradeAuthorization =
  | {
      readonly ok: true
      readonly subject: string
      readonly claims: UpgradeTicketClaims
      /** Caminho no processo dono: só dados do bilhete assinado, nada da query do cliente. */
      readonly upstreamPath: string
      readonly upstreamHeaders: Readonly<Record<string, string>>
      /** Devolve a vaga de socket simultâneo desta pessoa (no fechamento ou na falha do upgrade). */
      readonly release: () => void
    }
  | {
      readonly ok: false
      readonly status: number
      readonly code: string
      readonly message: string
      readonly retryAfterSeconds?: number
    }

export interface UpgradeAuthorizerDeps {
  rateLimiter: RateLimiter
  /**
   * Reserva uma vaga de socket simultâneo desta pessoa nesta rota, nesta réplica (síncrono, para
   * dois handshakes ao mesmo tempo não passarem juntos). `null` quando já tem `max` abertos.
   */
  reserveSocket(routeId: string, subject: string, max: number): (() => void) | null
  now?: () => number
}

const refuse = (
  status: number,
  code: string,
  message: string,
  retryAfterSeconds?: number,
): UpgradeAuthorization => ({ ok: false, status, code, message, retryAfterSeconds })

/**
 * Decide o upgrade do socket do Multiplayer, na ordem: caminho, origem, limite por IP, bilhete,
 * limite por pessoa e sockets simultâneos. O WSS nunca é um atalho em volta do RBAC: o bilhete só
 * sai da rota `connect`, que exige JWT da equipe (construção) e a `HostingPolicy` do serviço. O
 * limitador fora do ar RECUSA (falha fechada), ao contrário das rotas HTTP.
 */
export function createUpgradeAuthorizer(deps: UpgradeAuthorizerDeps) {
  const now = deps.now ?? (() => Date.now())
  /** O anel de cada rota (MP-59), lido uma vez: o schema já conferiu o formato no boot. */
  const rings = new WeakMap<SocketRouteConfig, KeyRing | null>()
  const ringOf = (route: SocketRouteConfig): KeyRing | null => {
    if (!rings.has(route)) rings.set(route, parseKeyRing(route.ticketKeys, route.internalToken))
    return rings.get(route) ?? null
  }

  /**
   * Uma consulta ao limitador. Erro ou falta de resposta no prazo (Redis travado sem lançar)
   * viram `unavailable`: o upgrade é recusado, nunca liberado nem pendurado.
   */
  async function within(
    key: string,
    max: number,
    timeoutMs: number,
  ): Promise<'ok' | 'limited' | 'unavailable'> {
    let timer: ReturnType<typeof setTimeout> | undefined
    const expired = new Promise<'unavailable'>((resolve) => {
      timer = setTimeout(() => resolve('unavailable'), timeoutMs)
    })
    const checked = deps.rateLimiter.check(key, max, MINUTE_MS).then(
      (decision) => (decision.allowed ? ('ok' as const) : ('limited' as const)),
      () => 'unavailable' as const,
    )
    try {
      return await Promise.race([checked, expired])
    } finally {
      clearTimeout(timer)
    }
  }

  return async function authorize(
    route: SocketRouteConfig,
    input: { url: URL; headers: Headers; clientIp: string },
  ): Promise<UpgradeAuthorization> {
    const rest = input.url.pathname.startsWith(`${route.pathPrefix}/`)
      ? input.url.pathname.slice(route.pathPrefix.length + 1).split('/')
      : []
    const [node, room] = rest
    if (rest.length !== 2 || !node || !room || !OPAQUE_ID.test(node) || !UUID.test(room))
      return refuse(404, 'NOT_FOUND', 'Rota não encontrada')

    const origin = input.headers.get('origin')
    if (!origin || !route.origins.includes(origin))
      return refuse(403, 'ORIGIN_FORBIDDEN', 'Origem não permitida')

    const byIp = await within(
      `socket:${route.id}:ip:${input.clientIp}`,
      route.limits.upgradesPerMinutePerIp,
      route.limits.limiterTimeoutMs,
    )
    if (byIp === 'unavailable') return refuse(503, 'SERVICE_UNAVAILABLE', 'Limitador indisponível')
    if (byIp === 'limited') return refuse(429, 'RATE_LIMITED', 'Muitas tentativas', 60)

    const tickets = input.url.searchParams.getAll('ticket')
    const ring = ringOf(route)
    const claims =
      ring && tickets.length === 1 && tickets[0]
        ? verifyUpgradeTicket(tickets[0], ring, now())
        : null
    if (!ring || !claims || claims.room !== room || claims.node !== node)
      return refuse(401, 'TICKET_INVALID', 'Bilhete inválido')

    const bySubject = await within(
      `socket:${route.id}:sub:${claims.sub}`,
      route.limits.upgradesPerMinutePerSubject,
      route.limits.limiterTimeoutMs,
    )
    if (bySubject === 'unavailable')
      return refuse(503, 'SERVICE_UNAVAILABLE', 'Limitador indisponível')
    if (bySubject === 'limited') return refuse(429, 'RATE_LIMITED', 'Muitas tentativas', 60)
    const release = deps.reserveSocket(route.id, claims.sub, route.limits.maxSocketsPerSubject)
    if (!release) return refuse(429, 'RATE_LIMITED', 'Conexões demais abertas')

    const at = now()
    return {
      ok: true,
      subject: claims.sub,
      claims,
      upstreamPath: `/${claims.node}/${claims.room}?sessionId=${claims.sid}`,
      upstreamHeaders: {
        [UPGRADE_PROOF_HEADERS.ticket]: tickets[0] as string,
        [UPGRADE_PROOF_HEADERS.origin]: origin,
        [UPGRADE_PROOF_HEADERS.at]: String(at),
        [UPGRADE_PROOF_HEADERS.proof]: signUpgradeProof({ jti: claims.jti, origin, at }, ring),
      },
      release,
    }
  }
}

export type UpgradeAuthorizer = ReturnType<typeof createUpgradeAuthorizer>

/**
 * Vagas de socket simultâneo por pessoa. É estado de CONEXÃO (o socket vive nesta réplica), não de
 * requisição: o limite entre réplicas é a taxa de upgrades no `GatewayStore`, e a vaga de jogo
 * de verdade (uma por pessoa) é do serviço de salas.
 */
export function createSocketSlots() {
  const open = new Map<string, number>()
  return {
    reserve(routeId: string, subject: string, max: number): (() => void) | null {
      const key = `${routeId}:${subject}`
      const current = open.get(key) ?? 0
      if (current >= max) return null
      open.set(key, current + 1)
      let released = false
      return () => {
        if (released) return
        released = true
        const left = (open.get(key) ?? 1) - 1
        if (left > 0) open.set(key, left)
        else open.delete(key)
      }
    },
  }
}

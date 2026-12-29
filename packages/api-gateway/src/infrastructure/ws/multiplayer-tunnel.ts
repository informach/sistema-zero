import type { Logger } from '@sistemazero/core/logging'
import type { UpgradeAuthorization } from '../../application/multiplayer/authorize-upgrade'
import {
  type ClientSocket,
  type ClientSocketHandlers,
  SOCKET_CLOSE_CODES,
  type SocketTransport,
  UPSTREAM_CLOSE_PASSTHROUGH,
} from '../../domain/ws/socket-transport.port'
import type { SocketRouteConfig } from '../config/gateway-config.schema'
import type { MultiplayerNodeResolver } from './multiplayer-node-resolver'

/** Fechamento do processo dono como o cliente recebe: só os códigos conhecidos, nunca o motivo. */
export function sanitizeUpstreamClose(code: number): number {
  return UPSTREAM_CLOSE_PASSTHROUGH.has(code) ? code : SOCKET_CLOSE_CODES.unavailable
}

/** Fechamento do cliente como o processo dono recebe: saída consentida (4000) ou queda (1000). */
export function sanitizeClientClose(code: number): number {
  return code === 4000 ? 4000 : 1000
}

/** Balde de fichas por conexão: `rate` por segundo com rajada `burst`. */
export class MessageBucket {
  #tokens: number
  #at: number
  constructor(
    private readonly rate: number,
    private readonly burst: number,
    now: number,
  ) {
    this.#tokens = burst
    this.#at = now
  }
  take(now: number): boolean {
    this.#tokens = Math.min(this.burst, this.#tokens + ((now - this.#at) / 1000) * this.rate)
    this.#at = now
    if (this.#tokens < 1) return false
    this.#tokens -= 1
    return true
  }
}

/**
 * O WebSocket do Bun com cabeçalhos no aperto de mão (`new WebSocket(url, { headers })`). Quem
 * compila este arquivo com a lib DOM (os testes do Members e da IA sobem o gateway) recebe o tipo do
 * navegador, que não tem a forma com opções; por isso o construtor é chamado por `Reflect.construct`
 * e o resultado é declarado como `WebSocket`. Em tempo de execução é sempre o Bun.
 */
function openUpstreamSocket(url: string, headers: Readonly<Record<string, string>>): WebSocket {
  const options: Bun.WebSocketOptions = { headers: { ...headers } }
  const socket: WebSocket = Reflect.construct(WebSocket, [url, options])
  return socket
}

const byteLength = (message: string | Buffer) =>
  typeof message === 'string' ? Buffer.byteLength(message) : message.byteLength

export interface MultiplayerSocketTransportDeps {
  authorize(
    route: SocketRouteConfig,
    input: { url: URL; headers: Headers; clientIp: string },
  ): Promise<UpgradeAuthorization>
  /**
   * O processo dono da sala do bilhete (6.6, MP-24): o serviço responde pelo banco e pelo registro
   * dos nós. Nunca uma réplica ao acaso.
   */
  resolveNode: MultiplayerNodeResolver
  logger: Logger
  now?: () => number
}

type TunnelEnd = 'client' | 'upstream' | 'gateway'

/**
 * Um túnel: o socket do cliente na borda e o socket da borda no processo dono. Os bytes passam sem
 * mudar; a borda só conta, limita e fecha. Ao fechar um lado, fecha o outro.
 */
class Tunnel {
  #client: ClientSocket | null = null
  #upstream: WebSocket | null = null
  #upstreamOpen = false
  #pending: (string | Buffer)[] = []
  #pendingBytes = 0
  #closed = false
  /** O código que o cliente recebe se o túnel fechou antes de o socket dele abrir. */
  #clientCode: number = SOCKET_CLOSE_CODES.unavailable
  #openTimer: ReturnType<typeof setTimeout> | undefined
  readonly #bucket: MessageBucket
  readonly #startedAt: number

  constructor(
    private readonly route: SocketRouteConfig,
    private readonly upstreamUrl: string,
    private readonly upstreamHeaders: Readonly<Record<string, string>>,
    private readonly context: { requestId: string; subject: string },
    private readonly deps: {
      logger: Logger
      now: () => number
      onFinished: (tunnel: Tunnel) => void
    },
  ) {
    this.#startedAt = deps.now()
    this.#bucket = new MessageBucket(
      route.limits.messagesPerSecond,
      route.limits.messageBurst,
      this.#startedAt,
    )
  }

  readonly handlers: ClientSocketHandlers = {
    open: (ws) => {
      if (this.#closed) {
        ws.close(this.#clientCode)
        return
      }
      this.#client = ws
      this.#connectUpstream()
    },
    message: (_ws, message) => this.#fromClient(message),
    drain: () => {},
    close: (_ws, code) => this.#clientClosed(code),
  }

  #connectUpstream() {
    let upstream: WebSocket
    try {
      upstream = openUpstreamSocket(this.upstreamUrl, this.upstreamHeaders)
    } catch (error) {
      // Só o nome: a mensagem do construtor pode trazer a URL (com o sessionId do bilhete).
      this.deps.logger.warn('gateway.socket_upstream_invalid', {
        route: this.route.id,
        requestId: this.context.requestId,
        error: error instanceof Error ? error.name : 'unknown',
      })
      this.finish(SOCKET_CLOSE_CODES.unavailable, 1000, 'gateway', 'upstream-invalid')
      return
    }
    upstream.binaryType = 'arraybuffer'
    this.#upstream = upstream
    this.#openTimer = setTimeout(
      () => this.finish(SOCKET_CLOSE_CODES.unavailable, 1000, 'gateway', 'upstream-timeout'),
      this.route.limits.upstreamOpenTimeoutMs,
    )
    upstream.addEventListener('open', () => {
      clearTimeout(this.#openTimer)
      if (this.#closed) return
      this.#upstreamOpen = true
      for (const message of this.#pending.splice(0)) upstream.send(message)
      this.#pendingBytes = 0
    })
    upstream.addEventListener('message', (event) => this.#fromUpstream(event.data))
    // O `close` vem depois do `error`; o código do erro (sem detalhe) é decidido lá.
    upstream.addEventListener('close', (event) => this.#upstreamClosed(event.code))
  }

  #fromClient(message: string | Buffer) {
    if (this.#closed) return
    const size = byteLength(message)
    if (size > this.route.limits.maxFrameBytes)
      return this.finish(SOCKET_CLOSE_CODES.tooLarge, 1000, 'gateway', 'frame-too-large')
    if (!this.#bucket.take(this.deps.now()))
      return this.finish(SOCKET_CLOSE_CODES.rateLimited, 1000, 'gateway', 'message-rate')
    const upstream = this.#upstream
    if (!upstream || !this.#upstreamOpen) {
      this.#pendingBytes += size
      if (this.#pendingBytes > this.route.limits.pendingBytes)
        return this.finish(SOCKET_CLOSE_CODES.rateLimited, 1000, 'gateway', 'pending-overflow')
      // O Bun pode reaproveitar o buffer depois do callback: a fila guarda uma cópia.
      this.#pending.push(typeof message === 'string' ? message : Buffer.from(message))
      return
    }
    if (upstream.bufferedAmount > this.route.limits.backpressureBytes)
      return this.finish(SOCKET_CLOSE_CODES.unavailable, 1000, 'gateway', 'upstream-backpressure')
    upstream.send(message)
  }

  #fromUpstream(data: unknown) {
    const client = this.#client
    if (this.#closed || !client) return
    if (typeof data === 'string') client.send(data)
    else if (data instanceof ArrayBuffer) client.send(data)
    else return
    if (client.getBufferedAmount() > this.route.limits.backpressureBytes)
      this.finish(SOCKET_CLOSE_CODES.slow, 1000, 'gateway', 'client-backpressure')
  }

  #upstreamClosed(code: number) {
    if (this.#closed) return
    this.finish(sanitizeUpstreamClose(code), null, 'upstream', 'upstream-closed', code)
  }

  #clientClosed(code: number) {
    if (this.#closed) return
    this.finish(null, sanitizeClientClose(code), 'client', 'client-closed', code)
  }

  /** Fecha os dois lados uma vez só. `null` = aquele lado já fechou. */
  finish(
    clientCode: number | null,
    upstreamCode: number | null,
    by: TunnelEnd,
    reason: string,
    observedCode?: number,
  ) {
    if (this.#closed) return
    this.#closed = true
    clearTimeout(this.#openTimer)
    this.#pending = []
    if (clientCode !== null) {
      this.#clientCode = clientCode
      this.#client?.close(clientCode)
    }
    const upstream = this.#upstream
    if (
      upstreamCode !== null &&
      upstream &&
      (upstream.readyState === WebSocket.OPEN || upstream.readyState === WebSocket.CONNECTING)
    )
      upstream.close(upstreamCode)
    this.deps.logger.info('gateway.socket_closed', {
      route: this.route.id,
      requestId: this.context.requestId,
      subject: this.context.subject,
      by,
      reason,
      clientCode,
      upstreamCode,
      observedCode,
      durationMs: this.deps.now() - this.#startedAt,
    })
    this.deps.onFinished(this)
  }
}

const toSocketUrl = (baseUrl: string) => baseUrl.replace(/\/$/, '').replace(/^http/i, 'ws')

/**
 * Transporte WebSocket do Multiplayer: autoriza o upgrade, aceita o socket no Bun.serve e abre o
 * socket no processo dono com a prova interna. Sem `fetch`, sem nova tentativa: um socket que cai
 * fecha tipado e o anfitrião pede um bilhete novo.
 */
export function createMultiplayerSocketTransport(
  deps: MultiplayerSocketTransportDeps,
): SocketTransport {
  const now = deps.now ?? (() => Date.now())
  const tunnels = new Set<Tunnel>()
  /** Depois do `closeAll` (desligamento), nenhum túnel novo nasce, nem de upgrade já em curso. */
  let closing = false
  const unavailable = {
    kind: 'refused' as const,
    status: 503,
    code: 'SERVICE_UNAVAILABLE',
    message: 'Serviço indisponível',
  }
  return {
    get activeTunnels() {
      return tunnels.size
    },
    async upgrade(context, route) {
      const decision = await deps.authorize(route, {
        url: context.url,
        headers: context.request.headers,
        clientIp: context.clientIp,
      })
      if (closing) {
        if (decision.ok) decision.release()
        return unavailable
      }
      if (!decision.ok) {
        deps.logger.info('gateway.socket_refused', {
          route: route.id,
          requestId: context.requestId,
          clientIp: context.clientIp,
          status: decision.status,
          code: decision.code,
        })
        return { kind: 'refused', ...decision }
      }
      const destination = await deps.resolveNode(route, decision.claims, context.requestId)
      if (closing) {
        decision.release()
        return unavailable
      }
      if (!destination.ok) {
        decision.release()
        return {
          kind: 'refused',
          status: destination.status,
          code: destination.code,
          message: destination.message,
        }
      }
      const tunnel = new Tunnel(
        route,
        `${toSocketUrl(destination.baseUrl)}${decision.upstreamPath}`,
        decision.upstreamHeaders,
        { requestId: context.requestId, subject: decision.subject },
        {
          logger: deps.logger,
          now,
          onFinished: (finished) => {
            tunnels.delete(finished)
            decision.release()
          },
        },
      )
      tunnels.add(tunnel)
      if (!context.accept(tunnel.handlers)) {
        tunnels.delete(tunnel)
        decision.release()
        return {
          kind: 'refused',
          status: 400,
          code: 'UPGRADE_REQUIRED',
          message: 'Esperava um WebSocket',
        }
      }
      deps.logger.info('gateway.socket_opened', {
        route: route.id,
        requestId: context.requestId,
        subject: decision.subject,
      })
      return { kind: 'upgraded' }
    },
    closeAll(code) {
      closing = true
      for (const tunnel of [...tunnels]) tunnel.finish(code, 1000, 'gateway', 'shutdown')
    },
  }
}

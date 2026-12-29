import type { SocketRouteConfig } from '../../infrastructure/config/gateway-config.schema'

/**
 * Códigos de fechamento que a BORDA emite (faixa 4000-4999 do WebSocket). O mesmo contrato mora
 * em `@sistemazero/multiplayer-client/room-protocol` (`GATEWAY_CLOSE_CODES`), conferido por teste
 * no pacote do Multiplayer. `slow` é o mesmo número da sala (cliente lento é a mesma situação).
 * 1009 (quadro grande demais) é do próprio WebSocket. A borda desligando fecha com `unavailable`
 * (o 1001 chega como 1000 no WebSocket do Bun 1.3.11 e o SDK o trataria como queda comum).
 */
export const SOCKET_CLOSE_CODES = Object.freeze({
  tooLarge: 1009,
  slow: 4103,
  rateLimited: 4429,
  unavailable: 4503,
} as const)

/**
 * Fechamentos do processo dono que passam pela borda sem mudar (sempre sem motivo): saída normal,
 * os do Colyseus que o SDK entende e os da sala (`ROOM_CLOSE_CODES`). Qualquer outro vira
 * `unavailable`: a borda não repassa código ou texto que ela não conhece.
 */
export const UPSTREAM_CLOSE_PASSTHROUGH: ReadonlySet<number> = new Set([
  1000, 4000, 4001, 4002, 4003, 4010, 4101, 4102, 4103, 4104, 4105, 4106,
])

/** O WebSocket do lado do cliente, como o Bun o entrega ao túnel. */
export interface ClientSocket {
  send(data: string | ArrayBufferView | ArrayBuffer): number
  close(code?: number, reason?: string): void
  getBufferedAmount(): number
}

/** Callbacks de um socket aceito; o Elysia despacha os eventos do Bun para `ws.data`. */
export interface ClientSocketHandlers {
  open(ws: ClientSocket): void
  message(ws: ClientSocket, message: string | Buffer): void
  drain(ws: ClientSocket): void
  close(ws: ClientSocket, code: number, reason: string): void
}

export interface SocketUpgradeContext {
  readonly requestId: string
  readonly clientIp: string
  readonly request: Request
  readonly url: URL
  /** O upgrade do Bun.serve com os callbacks do túnel; `false` se o pedido não era WebSocket. */
  accept(handlers: ClientSocketHandlers): boolean
}

export type UpgradeResult =
  | { readonly kind: 'upgraded' }
  | {
      readonly kind: 'refused'
      readonly status: number
      readonly code: string
      readonly message: string
      readonly retryAfterSeconds?: number
    }

/** Upgrade real e transporte bidirecional, separado do Forwarder HTTP. */
export interface SocketTransport {
  upgrade(context: SocketUpgradeContext, route: SocketRouteConfig): Promise<UpgradeResult>
  /** Desligamento: fecha os dois lados de todos os túneis abertos. */
  closeAll(code: number): void
  readonly activeTunnels: number
}

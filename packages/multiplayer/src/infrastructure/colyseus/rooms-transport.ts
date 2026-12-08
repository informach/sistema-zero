import { BunWebSockets } from '@colyseus/bun-websockets'
import type { AuthContext } from '@colyseus/core'
import { MULTIPLAYER_LIMITS_V1 as limits } from '@sistemazero/core/multiplayer'
import type { ServerWebSocket } from 'bun'
import type { SocketAdmission } from '../socket/socket-admission'

/**
 * O upgrade é deste caminho e deste `sessionId`, com o bilhete e a prova da borda, e o nó é este
 * processo. A sala ainda confere a geração e a reserva e consome o `jti` (onAuth).
 */
export function upgradeIsProven(
  admission: Pick<SocketAdmission, 'verify'>,
  processId: string,
  input: { pathname: string; sessionId: string | null; headers: Headers },
): boolean {
  const claims = admission.verify(input.headers)
  return (
    claims !== null &&
    claims.node === processId &&
    input.pathname === `/${claims.node}/${claims.room}` &&
    input.sessionId === claims.sid
  )
}

/** O que o transporte guarda do upgrade em `ws.data` (a mesma forma do `BunWebSockets`). */
interface UpgradeData {
  url: string
  searchParams: URLSearchParams
  headers: Headers
  remoteAddress: string
  context?: AuthContext
}

/** Fechamento do socket aberto sem a prova (política violada). Nada do Colyseus roda antes. */
export const UNPROVEN_SOCKET_CLOSE = 1008

interface RoomsTransportDeps {
  admission: Pick<SocketAdmission, 'verify'>
  /** O `processId` do Colyseus (`matchMaker.processId`), lido na hora do upgrade. */
  processId: () => string
}

/**
 * O `BunWebSockets` só chama o `beforeUpgrade` quando `Upgrade` é exatamente `websocket`, mas faz o
 * upgrade de qualquer pedido com `Sec-WebSocket-Key` (o Bun 1.3.11 responde 101 sem `Upgrade`).
 * Por isso a prova é conferida de novo na abertura, antes do ping, da sala e da reserva do
 * Colyseus: sem ela, o socket fecha com 1008 e a reserva da pessoa fica intacta.
 */
class ProvenRoomsTransport extends BunWebSockets {
  readonly #deps: RoomsTransportDeps

  constructor(deps: RoomsTransportDeps) {
    super({
      maxPayloadLength: limits.maxControlEnvelopeBytes,
      // Caminho comum: recusa antes do handshake (401), sem abrir socket.
      beforeUpgrade: (request, context) => {
        const url = new URL(request.url)
        const proven = upgradeIsProven(deps.admission, deps.processId(), {
          pathname: url.pathname,
          sessionId: url.searchParams.get('sessionId'),
          headers: context.headers,
        })
        return proven ? undefined : new Response(null, { status: 401 })
      },
    })
    this.#deps = deps
  }

  protected override async onConnection(rawClient: ServerWebSocket<UpgradeData>): Promise<void> {
    const { url, searchParams, headers } = rawClient.data
    const proven = upgradeIsProven(this.#deps.admission, this.#deps.processId(), {
      pathname: url,
      sessionId: searchParams.get('sessionId'),
      headers,
    })
    if (!proven) {
      rawClient.close(UNPROVEN_SOCKET_CLOSE)
      return
    }
    await super.onConnection(rawClient)
  }
}

/** O transporte Bun WebSockets das salas, com a prova da borda exigida no upgrade e na abertura. */
export function createRoomsTransport(deps: RoomsTransportDeps): BunWebSockets {
  return new ProvenRoomsTransport(deps)
}

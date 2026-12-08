import { Client, type ClientOptions } from '@colyseus/sdk'
import { MULTIPLAYER_ERRORS, type MultiplayerErrorCode } from '@sistemazero/core/multiplayer'
import {
  GATEWAY_CLOSE_CODES,
  MULTIPLAYER_SOCKET_PATH,
  ROOM_JOIN_REFUSED_CODE,
} from './room-protocol'

/** Transporte interno do host confiável. Não é uma API de rede para o código do aluno. */
export function createTransportClient(endpoint: string, options?: ClientOptions): Client {
  return new Client(endpoint, options)
}

export type SeatReservation = Parameters<Client['consumeSeatReservation']>[0]

/** O que a rota `connect` da borda devolve: a reserva de socket e o bilhete curto de uso único. */
export interface GatewayAdmission {
  seat: SeatReservation
  upgradeTicket: string
}

/** Recusa de entrada já no código do contrato; a tela escolhe a frase da audiência. */
export class RoomJoinError extends Error {
  constructor(readonly code: MultiplayerErrorCode) {
    super(code)
    this.name = 'RoomJoinError'
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const OPAQUE_ID = /^[A-Za-z0-9_-]{1,64}$/
/** Erros do Colyseus que significam reserva vencida, já usada ou recusada: bilhete inválido. */
const COLYSEUS_SEAT_ERRORS = new Set([522, 524, 525])

function isLoopback(hostname: string): boolean {
  return ['localhost', '127.0.0.1', '[::1]', '::1'].includes(hostname.toLowerCase())
}

/**
 * `urlBuilder` do SDK pinado: troca a URL que o SDK monta (`/:processId/:roomId?sessionId=…`) pela
 * da borda com o bilhete. O bilhete só vai para `wss` (ou `ws` em loopback de teste) e só para o
 * host da borda; o `sessionId` e qualquer outra query ficam de fora (a borda usa o do bilhete).
 */
export function gatewaySocketUrlBuilder(gatewayUrl: string, ticket: string): (url: URL) => string {
  const base = new URL(gatewayUrl)
  const secure = base.protocol === 'https:' || base.protocol === 'wss:'
  const local = (base.protocol === 'http:' || base.protocol === 'ws:') && isLoopback(base.hostname)
  if (!secure && !local) throw new Error('A borda do Multiplayer só aceita wss.')
  const socketProtocol = secure ? 'wss:' : 'ws:'
  return (url) => {
    if (url.host !== base.host) throw new Error('O bilhete só vai para a borda.')
    const segments = url.pathname.split('/').filter(Boolean)
    const node = segments.at(-2)
    const room = segments.at(-1)
    if (!node || !room || !OPAQUE_ID.test(node) || !UUID.test(room))
      throw new Error('Endereço de sala inválido.')
    const target = new URL(`${MULTIPLAYER_SOCKET_PATH}/${node}/${room}`, base)
    target.protocol = socketProtocol
    target.search = ''
    target.searchParams.set('ticket', ticket)
    return target.toString()
  }
}

/**
 * A recusa no código do contrato, venha da sala (erro 4900 com o código na mensagem), do
 * Colyseus (reserva vencida ou usada) ou da borda (fechamento tipado). O resto, inclusive a recusa
 * antes do handshake (origem, bilhete, limite), vira `SERVICE_UNAVAILABLE`: o anfitrião pede um
 * bilhete novo, e a rota HTTP responde com o motivo de verdade.
 */
export function normalizeRoomJoinError(error: unknown): MultiplayerErrorCode {
  if (!error || typeof error !== 'object') return 'SERVICE_UNAVAILABLE'
  const { code, message } = error as { code?: unknown; message?: unknown }
  if (
    code === ROOM_JOIN_REFUSED_CODE &&
    typeof message === 'string' &&
    Object.hasOwn(MULTIPLAYER_ERRORS, message)
  )
    return message as MultiplayerErrorCode
  if (typeof code !== 'number') return 'SERVICE_UNAVAILABLE'
  if (COLYSEUS_SEAT_ERRORS.has(code)) return 'TICKET_INVALID'
  if (code === GATEWAY_CLOSE_CODES.rateLimited) return 'RATE_LIMITED'
  if (code === GATEWAY_CLOSE_CODES.tooLarge) return 'PROTOCOL_MISMATCH'
  return 'SERVICE_UNAVAILABLE'
}

/**
 * Entra na sala pela borda com a admissão recebida da rota `connect`. Uma tentativa por bilhete:
 * a reconexão automática do SDK fica desligada (a volta pede reserva e bilhete novos).
 * `headers` só vale fora do navegador (o navegador manda a própria origem).
 */
export async function joinThroughGateway(
  gatewayUrl: string,
  admission: GatewayAdmission,
  options: { headers?: Record<string, string> } = {},
) {
  const client = new Client(gatewayUrl, {
    urlBuilder: gatewaySocketUrlBuilder(gatewayUrl, admission.upgradeTicket),
    ...(options.headers ? { headers: options.headers } : {}),
  })
  try {
    const room = await client.consumeSeatReservation(admission.seat)
    room.reconnection.enabled = false
    return room
  } catch (error) {
    throw new RoomJoinError(normalizeRoomJoinError(error))
  }
}

import {
  ROOM_CLIENT_MESSAGES,
  ROOM_SERVER_MESSAGES,
} from '@sistemazero/multiplayer-client/room-protocol'
import { createTransportClient } from '@sistemazero/multiplayer-client/transport'

/**
 * Um jogador de verdade (o SDK) num processo próprio, para o teste do cliente lento (MP-18): ele
 * entra pela reserva que o teste pediu, diz que está pronto e fica. O teste congela o processo
 * (SIGSTOP): o socket para de ser lido, como uma aba congelada ou uma rede que não escoa, e a fila
 * de envio do servidor cresce de verdade.
 */
const input = JSON.parse(process.argv[2] ?? '{}') as {
  endpoint: string
  headers: Record<string, string>
  seat: Parameters<ReturnType<typeof createTransportClient>['consumeSeatReservation']>[0]
}
const client = createTransportClient(input.endpoint, { headers: input.headers })
const room = await client.consumeSeatReservation(input.seat)
room.reconnection.enabled = false
let ready = false
room.onMessage(ROOM_SERVER_MESSAGES.room, () => {
  if (ready) return
  ready = true
  room.send(ROOM_CLIENT_MESSAGES.ready, {})
  process.stdout.write('pronto\n')
})
room.onMessage(ROOM_SERVER_MESSAGES.snapshot, () => {})
room.onMessage(ROOM_SERVER_MESSAGES.reaction, () => {})
room.onMessage(ROOM_SERVER_MESSAGES.refused, () => {})
room.onMessage(ROOM_SERVER_MESSAGES.ack, () => {})
room.onLeave((code: number) => {
  process.stdout.write(`saiu ${code}\n`)
  process.exit(0)
})
// Fica vivo até o teste encerrar o processo.
setInterval(() => {}, 60_000)

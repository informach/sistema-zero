/// <reference lib="webworker" />
import { createLocalRoom } from './controller'
import type { RoomRequest, RoomResponse, RoomSnapshot } from './roomProtocol'
import { type LocalRoomController, LocalRoomError, PLAYER_SLOTS, type PlayerSlot } from './types'

/**
 * O Worker da sala local: a autoridade, a rede simulada e as previsões rodam aqui, longe da
 * página. O contrato do Multiplayer pede o kernel num Worker supervisionado no navegador
 * (`kernelDeadlineMs`): se um passo travar, a página encerra este Worker inteiro.
 *
 * Depois de cada operação, a página recebe só as estatísticas e as visões das vagas.
 */

let room: LocalRoomController | null = null
let queue: Promise<unknown> = Promise.resolve()

function snapshot(): RoomSnapshot | null {
  if (!room) return null
  const stats = room.stats()
  const views: RoomSnapshot['views'] = {}
  if (stats.status === 'running' || stats.status === 'paused')
    for (const slot of PLAYER_SLOTS)
      if (stats.players.includes(slot)) {
        try {
          views[slot as PlayerSlot] = room.view(slot).current()
        } catch {
          // A vaga ainda não tem visão (entrada esperando a janela do kernel).
        }
      }
  return { stats, views }
}

async function handle(request: RoomRequest): Promise<string | undefined> {
  if (request.method === 'open') {
    if (room) throw new LocalRoomError('WRONG_STATUS', 'A sala deste Worker já foi aberta.')
    room = await createLocalRoom(request.config)
    return
  }
  if (!room) throw new LocalRoomError('WRONG_STATUS', 'A sala ainda não foi aberta.')
  switch (request.method) {
    case 'join':
      return void (await room.join(request.slot))
    case 'leave':
      return void (await room.leave(request.slot))
    case 'start':
      return void (await room.start())
    case 'step':
      return void (await room.step(request.ticks))
    case 'pause':
      return void room.pause()
    case 'resume':
      return void room.resume()
    case 'reset':
      return void (await room.reset())
    case 'dispose':
      return void (await room.dispose())
    case 'network':
      return void room.injectNetwork(request.profile, request.slot)
    case 'input':
      return void room.view(request.slot).sendInput(request.input)
    case 'action':
      return room.view(request.slot).sendAction(request.request)
  }
}

self.onmessage = (event: MessageEvent<RoomRequest>) => {
  const request = event.data
  queue = queue.then(async () => {
    let response: RoomResponse
    try {
      const value = await handle(request)
      response = { id: request.id, ok: true, ...(value ? { value } : {}), snapshot: snapshot() }
    } catch (error) {
      response = {
        id: request.id,
        ok: false,
        error: {
          code: error instanceof LocalRoomError ? error.code : 'FAILED',
          message: error instanceof Error ? error.message : String(error),
        },
        snapshot: snapshot(),
      }
    }
    self.postMessage(response)
  })
}

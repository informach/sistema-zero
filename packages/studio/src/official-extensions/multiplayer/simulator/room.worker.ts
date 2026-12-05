import {
  type ConfirmedSnapshot,
  type RulesArtifact,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { coalesceConfirmedSnapshots } from '@sistemazero/multiplayer-client/bridge'
import { createLocalRoom, localRoomQaProfile } from './controller'
import type {
  RoomConfirmationPacket,
  RoomRequest,
  RoomResponse,
  RoomSnapshot,
} from './roomProtocol'
import {
  type ConfirmationCloseReason,
  type LocalRoomController,
  LocalRoomError,
  PLAYER_SLOTS,
  type PlayerSlot,
} from './types'

/**
 * O Worker da sala local: a autoridade, a rede simulada e as previsões rodam aqui, longe da
 * página. No caminho normal, outro Worker supervisiona este calculador com o prazo
 * `kernelDeadlineMs` e o encerra inteiro se um passo travar. A página possui o supervisor.
 *
 * Depois de cada operação, a página recebe as vistas e um lote limitado por destinatário.
 * Não há stream paralelo: confirmações completas só saem na resposta do RPC supervisionado.
 */

let room: LocalRoomController | null = null
let queue: Promise<unknown> = Promise.resolve()
let rules: RulesArtifact | null = null
interface ConfirmationChannel {
  slot: PlayerSlot
  generation: number
  channelId: number
  pending: ConfirmedSnapshot | null
  reason: ConfirmationCloseReason | null
  release(): void
}
// No máximo uma assinatura física e um lote pendente por vaga.
const confirmations = new Map<number, ConfirmationChannel>()

function openConfirmations(slot: number, generation: number, channelId: number) {
  if (!room || !rules) throw new LocalRoomError('WRONG_STATUS', 'A sala ainda não foi aberta.')
  if (!Number.isInteger(slot) || !PLAYER_SLOTS.includes(slot as PlayerSlot))
    throw new LocalRoomError('INVALID_SLOT', 'A vaga não existe.')
  if (
    ![generation, channelId].every(
      (value) => Number.isInteger(value) && value > 0 && value <= 0xffffffff,
    )
  )
    throw new LocalRoomError('INVALID_INPUT', 'A identidade da assinatura não confere.')
  if (generation !== room.stats().generation)
    throw new LocalRoomError('STALE_VIEW', 'Esta participação pertence a outra sala.')
  const previous = confirmations.get(slot)
  if (previous?.generation === generation && previous.channelId === channelId) return
  // Conferir a participação antes de substituir o canal válido.
  const view = room.view(slot)
  const channel: ConfirmationChannel = {
    slot: slot as PlayerSlot,
    generation,
    channelId,
    pending: null,
    reason: null,
    release() {},
  }
  channel.release = view.subscribeConfirmations(
    (snapshot) => {
      channel.pending = coalesceConfirmedSnapshots(channel.pending, snapshot, rules!)
    },
    (reason) => {
      channel.pending = null
      channel.reason = reason
    },
  )
  previous?.release()
  confirmations.set(slot, channel)
}

function closeConfirmations(slot: number, generation: number, channelId: number) {
  const channel = confirmations.get(slot)
  if (!channel || channel.generation !== generation || channel.channelId !== channelId) return
  confirmations.delete(slot)
  channel.release()
}

function drainConfirmations(): readonly RoomConfirmationPacket[] {
  const packets: RoomConfirmationPacket[] = []
  for (const [slot, channel] of confirmations) {
    const { generation, channelId } = channel
    if (!channel.reason && room?.stats().generation !== generation) channel.reason = 'replaced'
    if (channel.reason) {
      confirmations.delete(slot)
      channel.release()
      packets.push({
        kind: 'closed',
        slot: channel.slot,
        generation,
        channelId,
        reason: channel.reason,
      })
    } else if (channel.pending) {
      packets.push({
        kind: 'state',
        slot: channel.slot,
        generation,
        channelId,
        snapshot: channel.pending,
      })
      channel.pending = null
    }
  }
  return packets
}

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

/** Validate at the mutation boundary, not against a page snapshot while reset is in flight. */
function requireParticipation(slot: number, participation: unknown) {
  if (participation === undefined) return // The trusted panel's global room controls.
  const active = room
  if (
    !active ||
    !participation ||
    typeof participation !== 'object' ||
    Array.isArray(participation) ||
    Object.keys(participation).length !== 2 ||
    !('generation' in participation) ||
    !('seatEpoch' in participation) ||
    typeof participation.generation !== 'number' ||
    typeof participation.seatEpoch !== 'number' ||
    !Number.isInteger(participation.generation) ||
    !Number.isInteger(participation.seatEpoch) ||
    participation.generation < 1 ||
    participation.generation > 0xffffffff ||
    participation.seatEpoch < 1 ||
    participation.seatEpoch > 0xffffffff ||
    participation.generation !== active.stats().generation ||
    participation.seatEpoch !== active.view(slot).current().seatEpoch
  )
    throw new LocalRoomError('STALE_VIEW', 'Esta execução pertence a outra participação.')
}

async function handle(request: RoomRequest): Promise<string | undefined> {
  if (request.method === 'open') {
    if (room) throw new LocalRoomError('WRONG_STATUS', 'A sala deste Worker já foi aberta.')
    const checked = validateRules(request.config.rules)
    if (!checked.ok)
      throw new LocalRoomError('INVALID_INPUT', 'As regras não passaram na conferência do kernel.')
    room = await createLocalRoom(request.config)
    rules = checked.value
    return
  }
  if (!room) throw new LocalRoomError('WRONG_STATUS', 'A sala ainda não foi aberta.')
  switch (request.method) {
    case 'confirmations-open':
      return void openConfirmations(request.slot, request.generation, request.channelId)
    case 'confirmations-close':
      return void closeConfirmations(request.slot, request.generation, request.channelId)
    case 'join':
      return void (await room.join(request.slot))
    case 'leave':
      requireParticipation(request.slot, request.participation)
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
      requireParticipation(request.slot, request.participation)
      return void room.view(request.slot).sendInput(request.input)
    case 'action':
      requireParticipation(request.slot, request.participation)
      return room.view(request.slot).sendAction(request.request)
  }
}

self.onmessage = (event: MessageEvent<RoomRequest>) => {
  const request = event.data
  const receivedWall=Date.now()
  queue = queue.then(async () => {
    const calculationStart = request.method === 'step' ? performance.now() : null
    if (calculationStart !== null) self.postMessage({ type: 'room-worker-started', id: request.id })
    let response: RoomResponse
    const processingWall=Date.now();let handled=performance.now(), projected=handled
    try {
      const value = await handle(request)
      handled=performance.now()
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
    projected=performance.now()
    const packets = drainConfirmations()
    if (packets.length) response.confirmations = packets
    if (calculationStart !== null) response.calculationMs = performance.now() - calculationStart
    Reflect.set(response,'__qaTiming',{id:request.id,receivedWall,processingWall,finishedWall:Date.now(),handleMs:handled-(calculationStart??handled),snapshotMs:projected-handled,drainMs:performance.now()-projected,phases:{...localRoomQaProfile}})
    self.postMessage(response)
  })
}

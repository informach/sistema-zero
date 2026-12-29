import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import {
  type ConfirmedSnapshot,
  MULTIPLAYER_LIMITS_V1 as limits,
  type RulesArtifact,
} from '@sistemazero/core/multiplayer'
import { coalesceConfirmedSnapshots } from '@sistemazero/multiplayer-client/bridge'
import type { RoomRequestBody } from './roomProtocol'
import {
  CONFIRMATION_CLOSE_REASONS,
  CONFIRMATION_SUBSCRIBER_LIMIT,
  type ConfirmationCloseReason,
  LocalRoomError,
  PLAYER_SLOTS,
  type PlayerSlot,
} from './types'

export interface RoomConfirmationSubscription {
  readonly initial: ConfirmedSnapshot
  close(): Promise<void>
}
type Observer = {
  active: boolean
  listener(snapshot: ConfirmedSnapshot): void
  onClose(reason: ConfirmationCloseReason): void
  removeAbort(): void
}
type Channel = {
  slot: PlayerSlot
  generation: number
  channelId: number
  latest: ConfirmedSnapshot | null
  observers: Set<Observer>
  opening: Promise<void>
}

/** Owner-only registry. One physical Worker subscription per seat, no growing event history. */
export function createRoomConfirmations(options: {
  rules: RulesArtifact
  identity: { simulationId: string; rulesHash: string; kernelHash: string }
  generation(): number | null
  available(): boolean
  request(body: RoomRequestBody): Promise<void>
}) {
  const channels = new Map<number, Channel>()
  let nextChannelId = 1

  function reportClose(observer: Observer, reason: ConfirmationCloseReason) {
    if (!observer.active) return
    observer.active = false
    observer.removeAbort()
    try {
      observer.onClose(reason)
    } catch (error) {
      console.error('[multiplayer-simulator] observador de encerramento falhou', error)
    }
  }
  function retire(channel: Channel, reason: ConfirmationCloseReason) {
    if (channels.get(channel.slot) !== channel) return
    channels.delete(channel.slot)
    const observers = [...channel.observers]
    channel.observers.clear()
    channel.latest = null
    for (const observer of observers) reportClose(observer, reason)
  }
  async function remove(channel: Channel, observer: Observer, reason?: ConfirmationCloseReason) {
    if (!channel.observers.delete(observer)) return
    if (reason) reportClose(observer, reason)
    else {
      observer.active = false
      observer.removeAbort()
    }
    if (channel.observers.size || channels.get(channel.slot) !== channel) return
    channels.delete(channel.slot)
    channel.latest = null
    if (options.available())
      await options.request({
        method: 'confirmations-close',
        slot: channel.slot,
        generation: channel.generation,
        channelId: channel.channelId,
      })
  }
  function deliver(channel: Channel, observer: Observer, snapshot: ConfirmedSnapshot) {
    if (!observer.active || channels.get(channel.slot) !== channel) return
    try {
      observer.listener(structuredClone(snapshot))
    } catch {
      // The callback can reset/dispose the room before throwing; remove() closes at most once.
      void remove(channel, observer, 'observer').catch(() => {})
    }
  }
  function accept(raw: unknown) {
    if (raw === undefined) return
    if (!Array.isArray(raw) || raw.length > limits.playersPerRoom)
      throw new LocalRoomError('FAILED', 'Lote de confirmações inválido.')
    const seen = new Set<number>()
    const staged: (
      | { channel: Channel; snapshot: ConfirmedSnapshot }
      | { channel: Channel; reason: ConfirmationCloseReason }
    )[] = []
    for (const packet of raw) {
      if (
        !packet ||
        typeof packet !== 'object' ||
        Array.isArray(packet) ||
        !PLAYER_SLOTS.includes(packet.slot) ||
        seen.has(packet.slot) ||
        ![packet.generation, packet.channelId].every(
          (value) => Number.isInteger(value) && value > 0 && value <= limits.maxUint32,
        )
      )
        throw new LocalRoomError('FAILED', 'Identidade da confirmação inválida.')
      seen.add(packet.slot)
      const channel = channels.get(packet.slot)
      if (
        !channel ||
        channel.generation !== packet.generation ||
        channel.channelId !== packet.channelId
      )
        continue
      if (Object.keys(packet).length !== 5 || (packet.kind !== 'state' && packet.kind !== 'closed'))
        throw new LocalRoomError('FAILED', 'Confirmação desconhecida.')
      if (packet.kind === 'closed') {
        if (!CONFIRMATION_CLOSE_REASONS.includes(packet.reason))
          throw new LocalRoomError('FAILED', 'Encerramento desconhecido.')
        staged.push({ channel, reason: packet.reason })
        continue
      }
      if (options.generation() !== channel.generation) {
        staged.push({ channel, reason: 'replaced' })
        continue
      }
      const snapshot = coalesceConfirmedSnapshots(null, packet.snapshot, options.rules)
      const { simulationId, kernelHash, rulesHash } = options.identity
      const previous = channel.latest
      if (
        snapshot.simulationId !== simulationId ||
        snapshot.kernelHash !== kernelHash ||
        snapshot.rulesHash !== rulesHash ||
        snapshot.privateState.playerSlot !== channel.slot ||
        (previous &&
          (snapshot.processGeneration !== previous.processGeneration ||
            snapshot.privateState.seatEpoch !== previous.privateState.seatEpoch ||
            snapshot.publicState.tick < previous.publicState.tick ||
            snapshot.publicState.revision < previous.publicState.revision ||
            (snapshot.publicState.tick === previous.publicState.tick &&
              snapshot.publicState.revision === previous.publicState.revision &&
              (canonicalJson(snapshot.publicState) !== canonicalJson(previous.publicState) ||
                canonicalJson(snapshot.privateState) !== canonicalJson(previous.privateState)))))
      )
        throw new LocalRoomError('FAILED', 'A confirmação não pertence a esta participação.')
      staged.push({ channel, snapshot })
    }
    // Validate the entire bounded RPC batch before any child execution can observe a part of it.
    for (const item of staged) {
      const { channel } = item
      if (channels.get(channel.slot) !== channel) continue
      if ('reason' in item) {
        retire(channel, item.reason)
        continue
      }
      // Keep only this bounded packet, never a growing union of the room's history.
      channel.latest = item.snapshot
      for (const observer of [...channel.observers]) deliver(channel, observer, item.snapshot)
    }
  }

  return {
    accept,
    closeAll(reason: ConfirmationCloseReason) {
      // Remove every channel before callbacks can attempt to observe another seat.
      const previous = [...channels.values()]
      channels.clear()
      for (const channel of previous) {
        const observers = [...channel.observers]
        channel.observers.clear()
        channel.latest = null
        for (const observer of observers) reportClose(observer, reason)
      }
    },
    async subscribe(
      slot: number,
      listener: Observer['listener'],
      onClose: Observer['onClose'],
      signal?: AbortSignal,
    ): Promise<RoomConfirmationSubscription> {
      if (signal?.aborted) throw new DOMException('Execução encerrada.', 'AbortError')
      const generation = options.generation()
      if (!options.available() || generation === null)
        throw new LocalRoomError('STALE_VIEW', 'A sala não recebe assinaturas agora.')
      if (!PLAYER_SLOTS.includes(slot as PlayerSlot))
        throw new LocalRoomError('INVALID_SLOT', 'A vaga não existe.')
      let channel = channels.get(slot)
      const fresh = !channel
      if (!channel) {
        if (nextChannelId > limits.maxUint32)
          throw new LocalRoomError('FAILED', 'O limite de execuções desta sala foi alcançado.')
        channel = {
          slot: slot as PlayerSlot,
          generation,
          channelId: nextChannelId++,
          latest: null,
          observers: new Set(),
          opening: Promise.resolve(),
        }
        channels.set(slot, channel)
      }
      if (channel.observers.size >= CONFIRMATION_SUBSCRIBER_LIMIT)
        throw new LocalRoomError(
          'INVALID_INPUT',
          'O limite de assinaturas desta vaga foi alcançado.',
        )
      const activeChannel = channel
      const observer: Observer = { active: true, listener, onClose, removeAbort() {} }
      channel.observers.add(observer)
      const aborted = () => {
        void remove(activeChannel, observer, 'disposed').catch(() => {})
      }
      if (signal) {
        signal.addEventListener('abort', aborted, { once: true })
        observer.removeAbort = () => signal.removeEventListener('abort', aborted)
      }
      if (fresh) {
        channel.opening = options
          .request({ method: 'confirmations-open', slot, generation, channelId: channel.channelId })
          .catch((error) => {
            retire(activeChannel, 'failed')
            throw error
          })
      } else if (channel.latest) deliver(channel, observer, channel.latest)
      await channel.opening
      if (!observer.active || channels.get(slot) !== channel || !channel.latest)
        throw new LocalRoomError('STALE_VIEW', 'Esta assinatura já foi encerrada.')
      return {
        initial: structuredClone(channel.latest),
        close: () => remove(activeChannel, observer),
      }
    },
  }
}

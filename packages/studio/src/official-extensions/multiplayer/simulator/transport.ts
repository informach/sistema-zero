import {
  type ConfirmedSnapshot,
  type KernelInput,
  MULTIPLAYER_LIMITS_V1 as limits,
  type PlayerSlot,
  type RuleCommand,
} from '@sistemazero/core/multiplayer'
import { LocalRoomError, type NetworkProfile, PLAYER_SLOTS } from './types'

/**
 * Rede simulada da sala local. Determinística: um gerador com semente decide atraso, variação,
 * perda, duplicata e reordenação, e o relógio é próprio (ms), separado do tick do kernel.
 *
 * Dois tipos de canal, como no protocolo:
 * - **Controles** (inputs de movimento) são descartáveis: podem se perder, chegar duas vezes ou
 *   fora de ordem. A autoridade usa o de maior `seq` por vaga e o kernel recusa `seq` velho.
 * - **Ações confirmáveis e estados confirmados** vão num canal confiável e ordenado (como o
 *   WebSocket da sala real): uma perda vira atraso de reenvio e segura os seguintes, a ordem de
 *   envio se mantém, e uma duplicata é um reenvio que chega logo depois do original.
 *
 * Filas com recusa explícita, nos limites de `MULTIPLAYER_LIMITS_V1`: controles por jogador em
 * trânsito (`maxQueuedInputsPerPlayer`) e bytes de estado na fila de envio de cada conexão
 * (`maxConnectionSendQueueBytes`): o que um reenvio ou a ordem do canal ainda segura, não o que
 * já está a caminho. O teto de ações pendentes por sala fica no controlador, que
 * sabe quando uma ação foi respondida.
 */

export const TICK_MS = 1000 / limits.authoritativeHz
/** Menor espera de reenvio de um pacote perdido no canal confiável (como o RTO mínimo do TCP). */
export const MIN_RETRANSMIT_MS = 200

export interface UplinkInput {
  kind: 'input'
  slot: PlayerSlot
  input: KernelInput
}
export interface UplinkCommand {
  kind: 'command'
  slot: PlayerSlot
  seatEpoch: number
  command: RuleCommand
  /** O tick confirmado que o jogador via ao pedir (base da janela de rebobinar). */
  viewTick: number
}
export type UplinkMessage = UplinkInput | UplinkCommand

export interface NetworkCounters {
  sent: number
  delivered: number
  lost: number
  duplicated: number
  reordered: number
}

interface Packet<T> {
  due: number
  /**
   * Quando o pacote sai da fila de envio para o fio. No canal confiável, um pacote segurado por
   * reenvio ou pela ordem fica na fila; o que já saiu está a caminho e não conta na fila.
   */
  departAt: number
  order: number
  message: T
  bytes: number
}

export function validateNetworkProfile(profile: NetworkProfile): NetworkProfile {
  const within = (value: unknown, max: number) =>
    typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max
  if (
    !profile ||
    typeof profile !== 'object' ||
    !within(profile.latencyMs, 1000) ||
    !within(profile.jitterMs, 500) ||
    !within(profile.loss, 0.5) ||
    !within(profile.duplicate, 0.5) ||
    !within(profile.reorder, 0.5)
  )
    throw new LocalRoomError('INVALID_NETWORK', 'Perfil de rede fora dos limites do simulador.')
  return {
    latencyMs: profile.latencyMs,
    jitterMs: profile.jitterMs,
    loss: profile.loss,
    duplicate: profile.duplicate,
    reorder: profile.reorder,
  }
}

/** Gerador mulberry32: rápido, com semente de 32 bits e sem depender do relógio. */
function random(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const bySchedule = <T>(a: Packet<T>, b: Packet<T>) => a.due - b.due || a.order - b.order

export interface VirtualNetwork {
  /** Agora, em ms do relógio da rede. */
  readonly now: number
  advanceTick(): void
  profile(slot: PlayerSlot): NetworkProfile
  setProfile(profile: NetworkProfile, slot?: PlayerSlot): void
  /** Controle descartável. Recusa explícita com a fila do jogador cheia. */
  sendInput(slot: PlayerSlot, input: KernelInput): void
  /** Ação confirmável, no canal confiável e ordenado. */
  sendCommand(message: UplinkCommand): void
  /** Estado confirmado de uma vaga. `false`: a fila da conexão estourou e foi esvaziada. */
  sendSnapshot(slot: PlayerSlot, snapshot: ConfirmedSnapshot): boolean
  /** O que chegou à autoridade, na ordem de chegada. */
  takeUplink(): UplinkMessage[]
  /** O que chegou a um jogador, na ordem de envio. */
  takeDownlink(slot: PlayerSlot): ConfirmedSnapshot[]
  /** Esquece o que estava a caminho de/para uma vaga (saída, troca de geração). */
  dropSlot(slot: PlayerSlot): void
  clear(): void
  queuedInputs(slot: PlayerSlot): number
  queuedCommands(): number
  hasCommand(slot: PlayerSlot, seatEpoch: number, operationId: string): boolean
  /** Estados a caminho de um jogador; `sendQueueBytes` é só o que ainda espera para sair. */
  downlink(slot: PlayerSlot): { messages: number; bytes: number; sendQueueBytes: number }
  readonly counters: Readonly<NetworkCounters>
}

export function createVirtualNetwork(options: {
  seed: number
  profile: NetworkProfile
}): VirtualNetwork {
  const next = random(options.seed)
  const base = validateNetworkProfile(options.profile)
  const profiles = new Map<PlayerSlot, NetworkProfile>(PLAYER_SLOTS.map((slot) => [slot, base]))
  let now = 0
  let order = 0
  let up: Packet<UplinkMessage>[] = []
  const down = new Map<PlayerSlot, Packet<ConfirmedSnapshot>[]>()
  /** Último horário de entrega de cada canal ordenado (`up:slot` e `down:slot`). */
  const ordered = new Map<string, number>()
  const counters: NetworkCounters = { sent: 0, delivered: 0, lost: 0, duplicated: 0, reordered: 0 }
  const encoder = new TextEncoder()

  const sendQueueBytes = (queue: readonly Packet<unknown>[]) =>
    queue.reduce((total, packet) => total + (packet.departAt > now ? packet.bytes : 0), 0)

  function rejectDownlink(slot: PlayerSlot, queue: Packet<ConfirmedSnapshot>[], rejected: number) {
    counters.lost += queue.length + rejected
    queue.length = 0
    ordered.delete(`down:${slot}`)
    return false
  }

  const jitter = (profile: NetworkProfile) => next() * profile.jitterMs
  const roll = (chance: number) => chance > 0 && next() < chance

  /** Canal confiável e ordenado: a perda vira reenvio, a ordem de envio se mantém. */
  function reliable<T>(
    queue: Packet<T>[],
    channel: string,
    profile: NetworkProfile,
    message: T,
    bytes: number,
  ) {
    counters.sent++
    const flight = profile.latencyMs + jitter(profile)
    let due = now + flight
    while (roll(profile.loss)) {
      counters.lost++
      due += Math.max(MIN_RETRANSMIT_MS, 2 * profile.latencyMs)
    }
    due = Math.max(due, ordered.get(channel) ?? 0)
    ordered.set(channel, due)
    queue.push({ due, departAt: due - flight, order: order++, message, bytes })
    if (roll(profile.duplicate)) {
      counters.duplicated++
      const again = due + 1
      ordered.set(channel, again)
      queue.push({ due: again, departAt: again - flight, order: order++, message, bytes })
    }
  }

  const network: VirtualNetwork = {
    get now() {
      return now
    },
    get counters() {
      return { ...counters }
    },
    advanceTick() {
      now += TICK_MS
    },
    profile(slot) {
      return { ...profiles.get(slot)! }
    },
    setProfile(profile, slot) {
      const safe = validateNetworkProfile(profile)
      for (const target of slot === undefined ? PLAYER_SLOTS : [slot]) profiles.set(target, safe)
    },
    sendInput(slot, input) {
      if (network.queuedInputs(slot) >= limits.maxQueuedInputsPerPlayer)
        throw new LocalRoomError(
          'INPUT_QUEUE_FULL',
          `O jogador ${slot} já tem ${limits.maxQueuedInputsPerPlayer} controles a caminho.`,
        )
      const profile = profiles.get(slot)!
      const bytes = encoder.encode(JSON.stringify(input)).byteLength
      counters.sent++
      if (roll(profile.loss)) {
        counters.lost++
        return
      }
      let due = now + profile.latencyMs + jitter(profile)
      if (roll(profile.reorder)) {
        counters.reordered++
        due += TICK_MS * (1 + Math.floor(next() * 3))
      }
      up.push({
        due,
        departAt: now,
        order: order++,
        message: { kind: 'input', slot, input },
        bytes,
      })
      if (roll(profile.duplicate) && network.queuedInputs(slot) < limits.maxQueuedInputsPerPlayer) {
        counters.duplicated++
        up.push({
          due: due + jitter(profile) + TICK_MS,
          departAt: now,
          order: order++,
          message: { kind: 'input', slot, input },
          bytes,
        })
      }
    },
    sendCommand(message) {
      const bytes = encoder.encode(JSON.stringify(message.command)).byteLength
      reliable(up, `up:${message.slot}`, profiles.get(message.slot)!, message, bytes)
    },
    sendSnapshot(slot, snapshot) {
      const queue = down.get(slot) ?? []
      down.set(slot, queue)
      const bytes = encoder.encode(JSON.stringify(snapshot)).byteLength
      // Conta só a fila de envio (o que ainda não saiu), não o que já está a caminho.
      const waiting = sendQueueBytes(queue)
      if (waiting + bytes > limits.maxConnectionSendQueueBytes) {
        // Como a sala real: a conexão que não acompanha cai e volta com um estado novo.
        // Nada é descartado em silêncio: o jogador fica em "precisa sincronizar".
        return rejectDownlink(slot, queue, 1)
      }
      reliable(queue, `down:${slot}`, profiles.get(slot)!, snapshot, bytes)
      // Reliable delivery may allocate an additional wire copy. Account for it
      // before accepting this connection's queue, not just for the original.
      if (sendQueueBytes(queue) > limits.maxConnectionSendQueueBytes)
        return rejectDownlink(slot, queue, 0)
      return true
    },
    takeUplink() {
      const arrived = up.filter((packet) => packet.due <= now).sort(bySchedule)
      if (arrived.length) up = up.filter((packet) => packet.due > now)
      counters.delivered += arrived.length
      return arrived.map((packet) => packet.message)
    },
    takeDownlink(slot) {
      const queue = down.get(slot)
      if (!queue?.length) return []
      const arrived = queue.filter((packet) => packet.due <= now).sort(bySchedule)
      if (!arrived.length) return []
      down.set(
        slot,
        queue.filter((packet) => packet.due > now),
      )
      counters.delivered += arrived.length
      return arrived.map((packet) => packet.message)
    },
    dropSlot(slot) {
      up = up.filter((packet) => packet.message.slot !== slot)
      down.delete(slot)
      ordered.delete(`up:${slot}`)
      ordered.delete(`down:${slot}`)
    },
    clear() {
      up = []
      down.clear()
      ordered.clear()
    },
    queuedInputs(slot) {
      return up.filter((packet) => packet.message.kind === 'input' && packet.message.slot === slot)
        .length
    },
    queuedCommands() {
      return up.filter((packet) => packet.message.kind === 'command').length
    },
    hasCommand(slot, seatEpoch, operationId) {
      return up.some(
        ({ message }) =>
          message.kind === 'command' &&
          message.slot === slot &&
          message.seatEpoch === seatEpoch &&
          message.command.operationId === operationId,
      )
    },
    downlink(slot) {
      const queue = down.get(slot) ?? []
      return {
        messages: queue.length,
        bytes: queue.reduce((total, packet) => total + packet.bytes, 0),
        sendQueueBytes: sendQueueBytes(queue),
      }
    },
  }
  return network
}

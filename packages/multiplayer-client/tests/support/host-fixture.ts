import type { ConfirmedSnapshot, PlayerSlot } from '@sistemazero/core/multiplayer'
import type { HostRoomConnection } from '../../src/host'
import type { GatewayAdmission } from '../../src/transport'

/** Um estado confirmado mínimo e completo, como a sala manda a cada destinatário. */
export function confirmedSnapshot(
  options: {
    tick?: number
    revision?: number
    lastInputSeq?: number | null
    slot?: PlayerSlot
    seatEpoch?: number
    simulationId?: string
  } = {},
): ConfirmedSnapshot {
  const tick = options.tick ?? 10
  const revision = options.revision ?? 3
  const slot = options.slot ?? 1
  const seatEpoch = options.seatEpoch ?? 1
  return {
    version: 1,
    simulationId: options.simulationId ?? 'a0000000-0000-4000-8000-000000000064',
    processGeneration: 1,
    kernelHash: 'b'.repeat(64),
    rulesHash: 'c'.repeat(64),
    publicState: {
      version: 1,
      tick,
      revision,
      phaseId: 'play',
      mode: 'cooperative',
      currentPlayer: null,
      globals: [],
      entities: [],
      players: [slot],
      teams: [],
      objectives: [],
      round: 1,
      finished: false,
      winner: null,
      publicRng: { key: [0, 0, 0, 0, 0, 0, 0, 0], position: [0, 0] },
      phaseStartedTick: 0,
      turnDeadlineTick: null,
      seatEpochs: [{ playerSlot: slot, epoch: seatEpoch }],
      admissionOpen: false,
      roundReady: true,
      hostSlot: 1,
      winnerSeatEpoch: null,
    },
    privateState: {
      version: 1,
      tick,
      revision,
      playerSlot: slot,
      entities: [],
      seatEpoch,
      lastInputSeq: options.lastInputSeq ?? null,
    },
    effects: [],
    outcomes: [],
  }
}

/** Uma conexão de sala de mentira: guarda o que o host mandou e deixa o teste falar pela sala. */
export class FakeRoomConnection implements HostRoomConnection {
  readonly sent: { type: string; payload: unknown }[] = []
  readonly handlers = new Map<string, (payload: unknown) => void>()
  leaveHandler: ((code: number) => void) | null = null
  leftConsented: boolean | null = null
  /** Quantas vezes o host encerrou o socket sem esperar a sala. */
  terminated = 0

  send(type: string, payload: unknown) {
    this.sent.push({ type, payload })
  }
  terminate() {
    this.terminated++
  }
  onMessage(type: string, callback: (payload: unknown) => void) {
    this.handlers.set(type, callback)
  }
  onLeave(callback: (code: number) => void) {
    this.leaveHandler = callback
  }
  async leave(consented?: boolean) {
    this.leftConsented = consented ?? true
    this.leaveHandler?.(consented === false ? 1000 : 4000)
  }
  /** A sala manda uma mensagem. */
  emit(type: string, payload: unknown) {
    this.handlers.get(type)?.(payload)
  }
  /** A conexão cai com um código (a sala, a borda ou a rede). */
  drop(code: number) {
    this.leaveHandler?.(code)
  }
  ofType(type: string) {
    return this.sent.filter((message) => message.type === type).map((message) => message.payload)
  }
}

export function admissionNumber(n: number): GatewayAdmission {
  return {
    seat: {
      name: 'mp-authoritative',
      roomId: 'a0000000-0000-4000-8000-0000000000aa',
      processId: 'proc',
      sessionId: `sessao-${n}`,
    },
    upgradeTicket: `bilhete-${n}`,
  }
}

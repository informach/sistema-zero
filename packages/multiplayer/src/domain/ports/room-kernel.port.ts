import type {
  KernelFrame,
  KernelSeed,
  MultiplayerErrorCode,
  PlayerSlot,
  PublicState,
} from '@sistemazero/core/multiplayer'
import type { SimulationStepResult } from '@sistemazero/multiplayer-sim/session'

/**
 * O resultado de um passo como sai do processo do kernel. Igual ao `SimulationStepResult`, menos
 * o frame autoritativo bruto: ele tem o estado privado de todos e não sai do processo do kernel.
 */
export type RoomKernelStep = Omit<SimulationStepResult, 'authoritativeFrame'>

export interface RoomKernelOpen {
  readonly rules: unknown
  readonly seed: KernelSeed
  readonly simulationId: string
  readonly players: readonly PlayerSlot[]
  readonly hostSlot: PlayerSlot
}

/** Uma rodada no kernel autoritativo. Uma chamada por vez; nunca reentrante. */
export interface RoomKernel {
  readonly state: PublicState
  step(frame: KernelFrame): Promise<RoomKernelStep>
  dispose(): Promise<void>
}

export interface RoomKernelFactory {
  /** O hash do kernel que esta fábrica executa (o qualificado, versionado no repositório). */
  readonly kernelHash: string
  open(input: RoomKernelOpen): Promise<RoomKernel>
}

/** Falha tipada do kernel: a sala acaba com o código, sem detalhe técnico para o cliente. */
export class RoomKernelError extends Error {
  constructor(readonly code: MultiplayerErrorCode) {
    super(code)
    this.name = 'RoomKernelError'
  }
}

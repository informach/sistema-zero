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
export type RoomKernelStep = Omit<SimulationStepResult, 'authoritativeFrame'> & {
  /**
   * MP-58: quanto o passo levou DENTRO do kernel (a parte de jogo que o juiz do orçamento confere),
   * sem a ida e volta ao processo. É a "CPU por tick" da sala na certificação de carga.
   */
  readonly workMs?: number
  /** MP-58: a CPU do passo no processo do kernel (ms), sem a espera pela máquina disputada. */
  readonly cpuMs?: number
}

export interface RoomKernelOpen {
  readonly rules: unknown
  readonly seed: KernelSeed
  readonly simulationId: string
  readonly players: readonly PlayerSlot[]
  readonly hostSlot: PlayerSlot
}

/** A retomada (6.5): a mesma abertura da rodada, mais o checkpoint autenticado do kernel. */
export interface RoomKernelRestore extends RoomKernelOpen {
  readonly checkpoint: Uint8Array
}

/** Uma rodada no kernel autoritativo. Uma chamada por vez; nunca reentrante. */
export interface RoomKernel {
  readonly state: PublicState
  step(frame: KernelFrame): Promise<RoomKernelStep>
  /**
   * O checkpoint completo do kernel (`sz_checkpoint`): privado, autenticado pelo próprio kernel
   * com a semente privada, a sala, as regras e o kernel. Nunca sai para um cliente.
   */
  checkpoint(): Promise<Uint8Array>
  dispose(): Promise<void>
}

export interface RoomKernelFactory {
  /** O hash do kernel que esta fábrica executa (o qualificado, versionado no repositório). */
  readonly kernelHash: string
  open(input: RoomKernelOpen): Promise<RoomKernel>
  /** Abre a rodada e restaura o checkpoint; recusado (truncado, de outra sala ou kernel), falha. */
  restore(input: RoomKernelRestore): Promise<RoomKernel>
}

/** Falha tipada do kernel: a sala acaba com o código, sem detalhe técnico para o cliente. */
export class RoomKernelError extends Error {
  constructor(readonly code: MultiplayerErrorCode) {
    super(code)
    this.name = 'RoomKernelError'
  }
}

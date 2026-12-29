import type { KernelFrame, KernelSeed } from '@sistemazero/core/multiplayer'
import race2d from '../../../../../../multiplayer-sim/tests/fixtures/2d-race.json'
import hybrid3d from '../../../../../../multiplayer-sim/tests/fixtures/3d-hybrid.json'
import race3d from '../../../../../../multiplayer-sim/tests/fixtures/3d-race.json'
import { replay2dFrame } from '../../../../../../multiplayer-sim/tests/fixtures/replay-2d-frames'
import { replay3dFrame } from '../../../../../../multiplayer-sim/tests/fixtures/replay-3d-frames'
import { replayHybridFrame } from '../../../../../../multiplayer-sim/tests/fixtures/replay-hybrid-frames'
import cards from '../../../../../../multiplayer-sim/tests/fixtures/rules/cards.json'
import type { LocalRoomConfig } from '../types'
import { qualifiedKernel } from './kernel'

/**
 * Cenários dos testes do simulador: as regras e os replays do próprio kernel
 * (`packages/multiplayer-sim/tests/fixtures`). As fixtures só alimentam entradas fixas; nenhuma
 * regra é reescrita aqui.
 */

export const SEED: KernelSeed = {
  public: [11, 22, 55, 66],
  private: [33, 44, 77, 88, 99, 111, 222, 333],
}
export const SIMULATION_ID = 'a0000000-0000-4000-8000-000000000001'

export interface Scenario {
  name: string
  rules: unknown
  /** Frame gravado do kernel para o tick (ausente: só o relógio da sala anda). */
  frame?: (tick: number) => KernelFrame
}

export const SCENARIOS = {
  cooperation2d: { name: 'cooperação 2D', rules: race2d, frame: replay2dFrame },
  turns2d: { name: 'turnos com cartas ocultas 2D', rules: cards },
  action3d: { name: 'ação competitiva 3D', rules: race3d, frame: replay3dFrame },
  hybrid3d: {
    name: 'híbrido 3D (cooperação, turnos e ação)',
    rules: hybrid3d,
    frame: replayHybridFrame,
  },
} satisfies Record<string, Scenario>

export async function roomConfig(
  rules: unknown,
  overrides: Partial<LocalRoomConfig> = {},
): Promise<LocalRoomConfig> {
  return {
    rules,
    kernel: await qualifiedKernel(),
    seed: SEED,
    simulationId: SIMULATION_ID,
    networkSeed: 1,
    recordJournal: true,
    ...overrides,
  }
}

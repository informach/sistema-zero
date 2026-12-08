import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer'

/**
 * Prazos do kernel na sala online, com as MESMAS regras da sala local do Estúdio (decisão da dona
 * em 06/12/2026, docs/qa/multiplayer/RELOGIO-DA-SALA-LOCAL-20261206.md; os valores são conferidos
 * contra `studio/.../simulator/roomDeadlines.ts` no teste de paridade):
 * - passo de jogo: a sala acaba se o TRABALHO medido em volta da chamada passar de
 *   `kernelDeadlineMs` (100 ms, o limite do Core, que não mudou);
 * - arranque (`sz_abi_check`, `sz_init`, `sz_prediction_init`, `sz_restore`, `sz_dispose`): o prazo
 *   é o da preparação;
 * - relógio de parede: só pega a chamada que nunca volta (2 s no passo, o da preparação na
 *   abertura). Uma pausa da máquina não derruba sala correta.
 */
export const KERNEL_WORK_DEADLINE_MS = MULTIPLAYER_LIMITS_V1.kernelDeadlineMs
export const KERNEL_SETUP_DEADLINE_MS = 20_000
export const KERNEL_CONTROL_DEADLINE_MS = 2_000

export const KERNEL_SETUP_OPERATIONS: ReadonlySet<string> = new Set([
  'sz_abi_check',
  'sz_init',
  'sz_prediction_init',
  'sz_restore',
  'sz_dispose',
])

/** Decide se o trabalho medido de um pedido passou do limite da sua categoria. */
export function exceedsWorkBudget(work: { setupMs: number; stepMs: number }): boolean {
  return work.stepMs > KERNEL_WORK_DEADLINE_MS || work.setupMs > KERNEL_SETUP_DEADLINE_MS
}

/** Prazo de parede de um pedido: só a chamada travada para por ele. */
export function wallDeadlineMs(op: 'open' | 'step' | 'dispose'): number {
  return op === 'step' ? KERNEL_CONTROL_DEADLINE_MS : KERNEL_SETUP_DEADLINE_MS
}

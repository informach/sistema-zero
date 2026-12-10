import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer'

/**
 * Prazos do kernel na sala online, com as MESMAS regras da sala local do Estúdio (decisões da dona
 * em 06/12/2026, docs/qa/multiplayer/RELOGIO-DA-SALA-LOCAL-20261206.md, e em 10/12/2026,
 * docs/qa/multiplayer/LIMITE-DO-PASSO-20261210.md; os valores e o juiz são conferidos contra
 * `studio/.../simulator/roomDeadlines.ts` no teste de paridade):
 * - passo de jogo: o TRABALHO medido em volta da chamada que passa de `kernelDeadlineMs` (100 ms,
 *   o limite do Core, que não mudou) é um estouro. A sala acaba com `STEP_OVERRUN_LIMIT` estouros
 *   entre as últimas `STEP_OVERRUN_WINDOW` medições, ou com um passo só acima de
 *   `STEP_CEILING_MS`. Uma pausa isolada da máquina não derruba sala correta;
 * - arranque (`sz_abi_check`, `sz_init`, `sz_prediction_init`, `sz_checkpoint`, `sz_restore`,
 *   `sz_dispose`): o prazo é o da preparação. O checkpoint (6.5) é o estado inteiro do solver e
 *   não entra no juiz do passo;
 * - relógio de parede: só pega a chamada que nunca volta (2 s no passo, o da preparação na
 *   abertura). Uma pausa da máquina não derruba sala correta.
 */
export const KERNEL_WORK_DEADLINE_MS = MULTIPLAYER_LIMITS_V1.kernelDeadlineMs
export const KERNEL_SETUP_DEADLINE_MS = 20_000
export const KERNEL_CONTROL_DEADLINE_MS = 2_000
export const STEP_OVERRUN_LIMIT = 3
export const STEP_OVERRUN_WINDOW = 20
export const STEP_CEILING_MS = 1_000

export const KERNEL_SETUP_OPERATIONS: ReadonlySet<string> = new Set([
  'sz_abi_check',
  'sz_init',
  'sz_prediction_init',
  'sz_checkpoint',
  'sz_restore',
  'sz_dispose',
])

/** Decide se o trabalho medido do arranque de um pedido passou do prazo da preparação. */
export function exceedsSetupBudget(work: { setupMs: number }): boolean {
  return work.setupMs > KERNEL_SETUP_DEADLINE_MS
}

export type StepVerdict = 'within' | 'overrun' | 'repeated' | 'ceiling'

/**
 * Juiz determinístico do trabalho dos passos de jogo de uma sala: a janela conta medições, não
 * tempo. `repeated` e `ceiling` acabam a sala; `overrun` só fica registrado.
 */
export function createStepJudge() {
  let measured = 0
  const overruns: number[] = []
  return {
    judge(workMs: number): StepVerdict {
      measured++
      while (overruns.length && (overruns[0] as number) <= measured - STEP_OVERRUN_WINDOW)
        overruns.shift()
      if (workMs > STEP_CEILING_MS) return 'ceiling'
      if (workMs <= KERNEL_WORK_DEADLINE_MS) return 'within'
      overruns.push(measured)
      return overruns.length >= STEP_OVERRUN_LIMIT ? 'repeated' : 'overrun'
    },
    get overruns() {
      return overruns.length
    },
  }
}
export type StepJudge = ReturnType<typeof createStepJudge>

/** Prazo de parede de um pedido: só a chamada travada para por ele. */
export function wallDeadlineMs(op: 'open' | 'step' | 'dispose'): number {
  return op === 'step' ? KERNEL_CONTROL_DEADLINE_MS : KERNEL_SETUP_DEADLINE_MS
}

import type { UsageBeatAction, UsageParcel } from '@sistemazero/core/usage-time'

import type { LearningCreationContext } from '../creations/learning-creation-context'

export type FirstClockAuthority = () => Promise<LearningCreationContext>

export interface UsageBeatInput {
  /** Obrigatória para criar o relógio. Sem ela, só se pode usar um relógio já existente. */
  firstClock?: FirstClockAuthority
  /** O perfil da criança. */
  userId: string
  /** A conta do responsável dona do perfil. */
  accountId: string
  now: Date
  action: UsageBeatAction
  /** A aba que manda o batimento (só a pausa da aba que bateu por último para o relógio). */
  tabId: string
}

/** Tempo de uso por perfil e dia (tabelas `usage_time_days` e `usage_time_clocks`). */
export interface UsageTimeRepository {
  /**
   * Trava o relógio do perfil, soma o intervalo desde o último batimento (`advanceUsageClock`),
   * grava o relógio novo e devolve os segundos de HOJE (dia de São Paulo de `now`), tudo numa
   * transação.
   */
  beat(input: UsageBeatInput): Promise<number>
  /** Segundos usados num dia (0 sem registro). */
  secondsOn(userId: string, day: string): Promise<number>
  /** Os dias com uso entre `fromDay` e `toDay` (inclusive). */
  days(userId: string, fromDay: string, toDay: string): Promise<UsageParcel[]>
}

import type {
  BusinessStats,
  ExitReason,
  MetricsExclusionInput,
  MetricsExclusionView,
} from '@sistemazero/core/business-metrics'

export interface BusinessMetricsPerson {
  userId: string
  name: string
}

/**
 * Leituras de negócio e contas de teste (melhoria do admin, Lote 12). Toda leitura exclui as
 * contas de teste ativas, pela conta ou pelo e-mail.
 */
export interface BusinessMetricsRepository {
  listExclusions(): Promise<MetricsExclusionView[]>
  /** `null` quando a conta ou o e-mail já está marcado. */
  addExclusion(
    input: MetricsExclusionInput,
    by: BusinessMetricsPerson,
    now: Date,
  ): Promise<MetricsExclusionView | null>
  removeExclusion(id: string, by: string, now: Date): Promise<boolean>
  /** O motivo da saída escolhido pela família (o último vale). */
  recordExitReason(
    subscriptionId: string,
    reason: ExitReason,
    actorId: string,
    now: Date,
  ): Promise<void>
  businessStats(input: {
    from: Date
    to: Date
    now: Date
    prepaidOfferIds: readonly string[]
  }): Promise<BusinessStats>
}

import type { CurrentParentReportDelivery } from '../guardians/parent-report-delivery-context'
import type { GuardianDashboardFacts } from './guardian-dashboard-reader.port'
import type { ParentReportGamesSnapshot } from './parent-report-games.port'

export interface ParentReportFactsSnapshot {
  disabled: boolean
  facts: readonly GuardianDashboardFacts[]
  games?: ParentReportGamesSnapshot
  sourceWindow?: Readonly<{ validUntil: string; assertCurrent(): number }>
}

/** A job purpose, not a fabricated interactive parent or Study session. */
export interface ParentReportFactsReader {
  read(
    scope: CurrentParentReportDelivery,
    report: { observedAt: string },
  ): Promise<ParentReportFactsSnapshot>
}

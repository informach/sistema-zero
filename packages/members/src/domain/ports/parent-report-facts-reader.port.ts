import type { CurrentParentReportDelivery } from '../guardians/parent-report-delivery-context'
import type { GuardianDashboardFacts } from './guardian-dashboard-reader.port'

/** A job purpose, not a fabricated interactive parent or Study session. */
export interface ParentReportFactsReader {
  read(
    scope: CurrentParentReportDelivery,
    report: { observedAt: string },
  ): Promise<{ disabled: boolean; facts: readonly GuardianDashboardFacts[] }>
}

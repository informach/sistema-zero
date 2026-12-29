import type {
  ParentReportAuthorization,
  ParentReportAuthorizationRequest,
  ParentReportCandidatePage,
  ParentReportCandidatesQuery,
} from '@sistemazero/core/parent-report-delivery'

/** Job purpose only. A candidate, payer or historical creator does not authorize a report. */
export interface ParentReportDeliveryRepository {
  candidates(query: ParentReportCandidatesQuery): Promise<ParentReportCandidatePage>
  authorize(request: ParentReportAuthorizationRequest): Promise<ParentReportAuthorization>
}

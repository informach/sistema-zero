import type {
  ParentReportAuthorization,
  ParentReportAuthorizationRequest,
  ParentReportCandidatePage,
  ParentReportCandidatesQuery,
} from '@sistemazero/core/parent-report-delivery'

export interface ParentReportDeliveryAuthority {
  candidates(query: ParentReportCandidatesQuery): Promise<ParentReportCandidatePage>
  authorize(request: ParentReportAuthorizationRequest): Promise<ParentReportAuthorization>
}

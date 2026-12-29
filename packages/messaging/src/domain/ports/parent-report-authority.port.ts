import type {
  ParentReportAcceptanceAuthority,
  ParentReportAcceptanceAuthorityRequest,
} from '@sistemazero/core/parent-report-delivery/acceptance'
/** Fonte privada de finalidade própria; nunca um SID parental criado por job. */
export interface ParentReportAcceptanceAuthorityPort {
  authorize(
    request: ParentReportAcceptanceAuthorityRequest,
  ): Promise<ParentReportAcceptanceAuthority>
}

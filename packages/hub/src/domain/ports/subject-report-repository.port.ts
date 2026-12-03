import type { HubSubjectSnapshot } from '@sistemazero/core/hub-moderation-delivery'
import type {
  HubSubjectReportRequest,
  HubSubjectReportResult,
} from '@sistemazero/core/hub-subject-report'

/** Server-authorized read purpose. Never serialized as a browser capability or job grant. */
export type AuthorizedHubSubjectReport = Readonly<{
  request: HubSubjectReportRequest
  subject: HubSubjectSnapshot
  authorizerAccountId: string
  checkedAt: string
  validUntil: string
  assertCurrent(): number
}>
export interface HubSubjectReportAuthority {
  authorize(request: HubSubjectReportRequest): Promise<AuthorizedHubSubjectReport>
}
export interface HubSubjectReportRepository {
  read(authority: AuthorizedHubSubjectReport): Promise<HubSubjectReportResult>
}

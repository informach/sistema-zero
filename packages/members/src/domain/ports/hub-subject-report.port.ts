import type {
  HubSubjectReportRequest,
  HubSubjectReportResponse,
} from '@sistemazero/core/hub-subject-report'
export type HubSubjectReportRead = Readonly<{ response: HubSubjectReportResponse; assertCurrent(): number }>
export interface HubSubjectReportGateway {
  read(
    request: HubSubjectReportRequest,
    assertCurrent: () => number,
  ): Promise<HubSubjectReportRead>
}

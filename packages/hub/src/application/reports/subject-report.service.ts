import {
  HubSubjectReportRequestSchema,
  HubSubjectReportResponseSchema,
} from '@sistemazero/core/hub-subject-report'
import type {
  HubSubjectReportAuthority,
  HubSubjectReportRepository,
} from '../../domain/ports/subject-report-repository.port'

export class HubSubjectReportService {
  constructor(
    private readonly authority: HubSubjectReportAuthority,
    private readonly reports: HubSubjectReportRepository,
  ) {}
  async read(input: unknown) {
    const request = HubSubjectReportRequestSchema.parse(input)
    const scope = await this.authority.authorize(request)
    scope.assertCurrent()
    const result = await this.reports.read(scope)
    scope.assertCurrent()
    const response = HubSubjectReportResponseSchema.parse({
      request: scope.request,
      checkedAt: scope.checkedAt,
      validUntil: scope.validUntil,
      result,
    })
    scope.assertCurrent()
    return response
  }
}

import {
  canonicalWeeklyParentReportGamesResponse,
  WeeklyParentReportGamesRequestSchema,
  WeeklyParentReportGamesResponseSchema,
} from '@sistemazero/core/hub-subject-report/weekly-parent'
import { sha256Hex } from '@sistemazero/core/security'
import type {
  WeeklyParentReportGamesAuthority,
  WeeklyParentReportGamesRepository,
} from '../../domain/ports/weekly-parent-report-games.port'

export class WeeklyParentReportGamesService {
  constructor(
    private readonly authority: WeeklyParentReportGamesAuthority,
    private readonly reports: WeeklyParentReportGamesRepository,
  ) {}
  async read(input: unknown) {
    const request = WeeklyParentReportGamesRequestSchema.parse(input),
      scope = await this.authority.authorize(request)
    scope.assertCurrent()
    const result = await this.reports.read(scope)
    scope.assertCurrent()
    const response = WeeklyParentReportGamesResponseSchema.parse({
      request: scope.request,
      checkedAt: scope.checkedAt,
      validUntil: scope.validUntil,
      result,
      snapshotHash: sha256Hex(
        canonicalWeeklyParentReportGamesResponse({ request: scope.request, result }),
      ),
    })
    scope.assertCurrent()
    return response
  }
}

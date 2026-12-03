import { WeeklyParentReportGamesRequestSchema } from '@sistemazero/core/hub-subject-report/weekly-parent'
import { parentReportWeekBounds } from '@sistemazero/core/parent-report-delivery/acceptance'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import { weeklyPeriodKey } from '../../domain/gamification/missions'
import type { CurrentParentReportDelivery } from '../../domain/guardians/parent-report-delivery-context'
import type {
  ParentReportFactsReader,
  ParentReportFactsSnapshot,
} from '../../domain/ports/parent-report-facts-reader.port'
import {
  ParentReportGamesDependencyUnavailableError,
  type ParentReportGamesGateway,
} from '../../domain/ports/parent-report-games.port'

/** Compose independently authorized local and publication facts; the source lease only shrinks. */
export class ParentReportSnapshotReader implements ParentReportFactsReader {
  constructor(
    private readonly local: ParentReportFactsReader,
    private readonly games: ParentReportGamesGateway,
  ) {}
  async read(
    scope: CurrentParentReportDelivery,
    report: { observedAt: string },
  ): Promise<ParentReportFactsSnapshot> {
    const snapshot = await this.local.read(scope, report)
    scope.assertCurrent()
    if (snapshot.disabled) return snapshot
    const recipient = scope.recipient,
      children = [...scope.children].sort((a, b) =>
        a.identity.profileId.localeCompare(b.identity.profileId),
      ),
      weekKey = weeklyPeriodKey(localDateSaoPaulo(new Date(report.observedAt))),
      bounds = parentReportWeekBounds(weekKey),
      request = WeeklyParentReportGamesRequestSchema.parse({
        purpose: 'weekly_parent_report_games_v1',
        consumer: 'members',
        operationId: scope.request.operationId,
        window: {
          checkedAt: scope.request.window.checkedAt,
          validUntil: new Date(scope.deadline).toISOString(),
        },
        scope: {
          guardian: {
            accountId: recipient.accountId,
            generationCreatedAt: recipient.generationCreatedAt,
          },
          children: children.map(({ name: _name, ...child }) => child),
          weekKey,
          report: { from: bounds.from, observedAt: report.observedAt },
        },
        // Email details are bounded; hasMore is preserved and surfaced, never interpreted as a library limit.
        pages: children.map((child) => ({
          profileId: child.identity.profileId,
          after: null,
          limit: 10,
        })),
      })
    try {
      const result = await this.games.read(request, scope.assertCurrent)
      result.assertCurrent()
      scope.assertCurrent()
      return {
        ...snapshot,
        games: {
          state: 'available',
          rows: structuredClone(result.response.result),
          snapshotHash: result.response.snapshotHash,
        },
        sourceWindow: {
          validUntil: result.response.validUntil,
          assertCurrent: result.assertCurrent,
        },
      }
    } catch (error) {
      scope.assertCurrent()
      if (!(error instanceof ParentReportGamesDependencyUnavailableError)) throw error
      return { ...snapshot, games: { state: 'unavailable' } }
    }
  }
}

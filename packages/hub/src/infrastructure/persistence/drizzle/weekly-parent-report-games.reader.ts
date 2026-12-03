import { DomainError } from '@sistemazero/core/errors'
import { WeeklyParentReportGamesResultSchema } from '@sistemazero/core/hub-subject-report/weekly-parent'
import { sql } from 'drizzle-orm'
import { HubGeneralStorageUnavailableError } from '../../../domain/identity/hub-general-context'
import type {
  AuthorizedWeeklyParentReportGames,
  WeeklyParentReportGamesRepository,
} from '../../../domain/ports/weekly-parent-report-games.port'
import type { Database } from './db'
import { assertLearningSubjectOpen } from './learning-subject-lock'
import { readSubjectShowcase } from './subject-showcase-projection'

/** Coorte completa numa única fotografia SQL; o criador histórico não é a conta autorizadora. */
export class DrizzleWeeklyParentReportGamesRepository implements WeeklyParentReportGamesRepository {
  constructor(private readonly db: Database) {}
  async read(authority: AuthorizedWeeklyParentReportGames) {
    authority.assertCurrent()
    try {
      const result = await this.db.transaction(
        async (tx) => {
          const budget = async () => {
            const remaining = Math.max(
              1,
              Math.floor(Date.parse(authority.validUntil) - authority.assertCurrent()),
            )
            await tx.execute(
              sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
            )
            authority.assertCurrent()
          }
          await budget()
          await assertLearningSubjectOpen(
            tx,
            {
              kind: 'adult_account',
              accountId: authority.guardianId,
            },
            budget,
          )
          const result = []
          for (const [index, subject] of authority.subjects.entries()) {
            const page = authority.request.pages[index]
            if (!page || subject.subjectId !== page.profileId)
              throw new HubGeneralStorageUnavailableError()
            const projection = await readSubjectShowcase(
              { tx, budget, assertCurrent: authority.assertCurrent },
              subject,
              {
                kind: 'showcase',
                from: authority.request.scope.report.from,
                to: authority.request.scope.report.observedAt,
                after: page.after,
                limit: page.limit,
              },
            )
            if (projection.kind !== 'showcase') throw new HubGeneralStorageUnavailableError()
            result.push({ subject, ...projection, hasMore: projection.nextCursor !== null })
          }
          authority.assertCurrent()
          return WeeklyParentReportGamesResultSchema.parse(result)
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      authority.assertCurrent()
      return result
    } catch (error) {
      if (error instanceof DomainError) throw error
      throw new HubGeneralStorageUnavailableError()
    }
  }
}

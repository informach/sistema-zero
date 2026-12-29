import { DomainError } from '@sistemazero/core/errors'
import { HubSubjectReportResultSchema } from '@sistemazero/core/hub-subject-report'
import { sql } from 'drizzle-orm'
import { HubGeneralStorageUnavailableError } from '../../../domain/identity/hub-general-context'
import type {
  AuthorizedHubSubjectReport,
  HubSubjectReportRepository,
} from '../../../domain/ports/subject-report-repository.port'
import type { Database } from './db'
import { readGeneralActivityForSubjects } from './general-subject-activity.reader'
import { assertLearningSubjectOpen } from './learning-subject-lock'
import { readSubjectShowcase } from './subject-showcase-projection'

/** Historical read only. Never adopts an unqualified author or refreshes the original purpose. */
export class DrizzleHubSubjectReportRepository implements HubSubjectReportRepository {
  constructor(private readonly db: Database) {}
  async read(authority: AuthorizedHubSubjectReport) {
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
          await assertLearningSubjectOpen(tx, {
            kind: 'adult_account',
            accountId: authority.authorizerAccountId,
          })
          if (authority.subject.subjectKind === 'adult_account') {
            await budget()
            await assertLearningSubjectOpen(tx, {
              kind: 'adult_account',
              accountId: authority.subject.subjectId,
            })
          }
          const scope = { tx, budget, assertCurrent: authority.assertCurrent },
            query = authority.request.query
          if (query.kind === 'activity') {
            const [item] = await readGeneralActivityForSubjects(scope, [authority.subject])
            if (!item) throw new HubGeneralStorageUnavailableError()
            const { subject: _subject, ...counts } = item
            const projection = HubSubjectReportResultSchema.parse({
              kind: 'activity',
              ...counts,
              lastClubActivityAt: counts.lastClubActivityAt?.toISOString() ?? null,
              lastShowcaseAt: counts.lastShowcaseAt?.toISOString() ?? null,
            })
            authority.assertCurrent()
            return projection
          }
          return readSubjectShowcase(scope, authority.subject, query)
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

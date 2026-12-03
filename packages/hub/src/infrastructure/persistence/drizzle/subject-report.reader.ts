import { DomainError } from '@sistemazero/core/errors'
import { HubSubjectReportResultSchema } from '@sistemazero/core/hub-subject-report'
import { and, desc, eq, gte, lt, sql } from 'drizzle-orm'
import {
  HubGeneralStorageUnavailableError,
  sameHubSubject,
} from '../../../domain/identity/hub-general-context'
import type {
  AuthorizedHubSubjectReport,
  HubSubjectReportRepository,
} from '../../../domain/ports/subject-report-repository.port'
import type { Database } from './db'
import { readGeneralActivityForSubjects } from './general-subject-activity.reader'
import { projectGeneralSubjects } from './general-subject-context'
import { assertLearningSubjectOpen } from './learning-subject-lock'
import { threads } from './schema'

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
          await budget()
          const rows = await tx
            .select({
              id: threads.id,
              authorId: threads.authorId,
              authorAccountId: threads.authorAccountId,
              title: threads.title,
              playId: threads.playId,
              createdAt: sql<string>`to_char(${threads.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
            })
            .from(threads)
            .where(
              and(
                eq(threads.authorId, authority.subject.subjectId),
                eq(threads.isShowcase, true),
                eq(threads.status, 'visible'),
                gte(threads.createdAt, new Date(query.from)),
                lt(threads.createdAt, new Date(query.to)),
                sql`exists(select 1 from hub.channels report_channel join hub.spaces report_space on report_space.id=report_channel.space_id where report_channel.id=${threads.channelId} and report_space.institution_id is null)`,
              ),
            )
            .orderBy(desc(threads.createdAt), desc(threads.id))
          await budget()
          const qualified = await projectGeneralSubjects(tx, 'thread', rows)
          const pending = qualified.some((row) => !row.authorSubject)
          const owned = qualified
            .filter(
              (row) => row.authorSubject && sameHubSubject(row.authorSubject, authority.subject),
            )
            .filter(
              (row) =>
                !query.after ||
                row.createdAt < query.after.createdAt ||
                (row.createdAt === query.after.createdAt && row.id < query.after.id),
            )
          const page = owned.slice(0, query.limit),
            tail = page.at(-1)
          const projection = HubSubjectReportResultSchema.parse({
            kind: 'showcase',
            legacyState: pending ? 'classification_pending' : 'known',
            items: page.map((row) => ({
              id: row.id,
              title: row.title,
              playId: row.playId,
              createdAt: row.createdAt,
            })),
            nextCursor:
              owned.length > page.length && tail
                ? { id: tail.id, createdAt: tail.createdAt }
                : null,
          })
          authority.assertCurrent()
          return projection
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

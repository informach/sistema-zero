import { DomainError } from '@sistemazero/core/errors'
import { and, desc, eq, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm'
import { AccessUnavailableError } from '../../../domain/hub-errors'
import { HubSubjectClassificationRequiredError } from '../../../domain/identity/hub-general-context'
import type { FamilyShowcaseReadContext } from '../../../domain/showcase/family-showcase-read-context'
import type { Database } from './db'
import { generalSubjectPredicate, projectGeneralSubjects } from './general-subject-context'
import { channels, spaces, threads } from './schema'

/** Tupla completa antes de LIMIT; público visual nunca escolhe o namespace. */
export async function readFamilyShowcase(
  db: Database,
  context: FamilyShowcaseReadContext,
  limit: number,
) {
  context.assertCurrent()
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 96) throw new AccessUnavailableError()
  try {
    const result = await db.transaction(
      async (tx) => {
        const budget = async () => {
          const remaining = Math.floor(Date.parse(context.validUntil) - context.assertCurrent())
          await tx.execute(
            sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
          )
          context.assertCurrent()
        }
        await budget()
        const [unclassified] = await tx
          .select({ id: threads.id })
          .from(threads)
          .innerJoin(channels, eq(channels.id, threads.channelId))
          .innerJoin(spaces, eq(spaces.id, channels.spaceId))
          .where(
            and(
              eq(threads.isShowcase, true),
              eq(threads.status, 'visible'),
              isNotNull(threads.playId),
              isNull(spaces.institutionId),
              inArray(
                threads.authorId,
                context.subjects.map((s) => s.subjectId),
              ),
              sql`not exists(select 1 from hub.general_content_subjects gs where gs.target_kind='thread' and gs.target_id=${threads.id}) and not exists(select 1 from hub.learning_publication_subjects ps where ps.target_kind='thread' and ps.target_id=${threads.id})`,
            ),
          )
          .limit(1)
        context.assertCurrent()
        if (unclassified) throw new HubSubjectClassificationRequiredError()
        await budget()
        const rows = await tx
          .select({
            id: threads.id,
            authorId: threads.authorId,
            authorAccountId: threads.authorAccountId,
            title: threads.title,
            playId: threads.playId,
            coverImageUrl: threads.coverImageUrl,
            createdAt: threads.createdAt,
          })
          .from(threads)
          .innerJoin(channels, eq(channels.id, threads.channelId))
          .innerJoin(spaces, eq(spaces.id, channels.spaceId))
          .where(
            and(
              eq(threads.isShowcase, true),
              eq(threads.status, 'visible'),
              isNotNull(threads.playId),
              isNull(spaces.institutionId),
              or(
                ...context.subjects.map((subject) =>
                  generalSubjectPredicate('thread', sql`${threads.id}`, subject),
                ),
              ),
            ),
          )
          .orderBy(desc(threads.createdAt), desc(threads.id))
          .limit(limit)
        context.assertCurrent()
        const projected = await projectGeneralSubjects(tx, 'thread', rows, budget)
        context.assertCurrent()
        return projected.flatMap((row) =>
          row.playId && row.authorSubject
            ? [
                {
                  threadId: row.id,
                  authorId: row.authorId,
                  authorKind:
                    row.authorSubject.subjectKind === 'learner_profile'
                      ? ('child' as const)
                      : ('adult' as const),
                  title: row.title,
                  playId: row.playId,
                  coverImageUrl: row.coverImageUrl,
                  createdAt: row.createdAt,
                },
              ]
            : [],
        )
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    context.assertCurrent()
    return result
  } catch (error) {
    if (error instanceof DomainError) throw error
    throw new AccessUnavailableError()
  }
}

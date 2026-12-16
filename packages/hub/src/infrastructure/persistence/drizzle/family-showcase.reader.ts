import { DomainError } from '@sistemazero/core/errors'
import {
  FAMILY_SHOWCASE_LIMIT,
  type FamilyShowcaseCursor,
} from '@sistemazero/core/family-membership'
import { and, desc, eq, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm'
import { AccessUnavailableError } from '../../../domain/hub-errors'
import { HubSubjectClassificationRequiredError } from '../../../domain/identity/hub-general-context'
import { FamilyShowcaseChangedError } from '../../../domain/showcase/family-showcase-errors'
import type { FamilyShowcaseReadContext } from '../../../domain/showcase/family-showcase-read-context'
import type { Database } from './db'
import { generalSubjectPredicate, projectGeneralSubjects } from './general-subject-context'
import { channels, spaces, threads } from './schema'

/** Tupla completa antes de LIMIT; público visual nunca escolhe o namespace. */
export async function readFamilyShowcase(
  db: Database,
  context: FamilyShowcaseReadContext,
  limit: number,
  cursor: FamilyShowcaseCursor | null = null,
) {
  context.assertCurrent()
  if (
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > FAMILY_SHOWCASE_LIMIT ||
    (cursor && cursor.viewerId !== context.viewerId)
  )
    throw new AccessUnavailableError()
  if (cursor && cursor.rosterHash !== context.rosterHash) throw new FamilyShowcaseChangedError()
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
        const latest = tx
          .selectDistinctOn([threads.playId], {
            id: threads.id,
            authorId: threads.authorId,
            authorAccountId: threads.authorAccountId,
            title: threads.title,
            playId: threads.playId,
            coverImageUrl: threads.coverImageUrl,
            // Mesa da família, lote 5: as jogadas do link público ("12 jogadas" no Mural da família).
            playsCount: threads.playsCount,
            createdAt: threads.createdAt,
            cursorCreatedAt:
              sql<string>`to_char(${threads.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`.as(
                'cursor_created_at',
              ),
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
          .orderBy(threads.playId, desc(threads.createdAt), desc(threads.id))
          .as('latest_family_games')
        const rows = await tx
          .select()
          .from(latest)
          .where(
            cursor
              ? sql`(${latest.createdAt}<${cursor.createdAt}::timestamptz or (${latest.createdAt}=${cursor.createdAt}::timestamptz and ${latest.id}<${cursor.threadId}::uuid))`
              : undefined,
          )
          .orderBy(desc(latest.createdAt), desc(latest.id))
          .limit(limit + 1)
        context.assertCurrent()
        const projected = await projectGeneralSubjects(tx, 'thread', rows, budget)
        context.assertCurrent()
        const items = projected.slice(0, limit).flatMap((row) =>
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
                  playsCount: row.playsCount,
                },
              ]
            : [],
        )
        const hasMore = rows.length > limit,
          last = rows.slice(0, limit).at(-1)
        return {
          items,
          hasMore,
          nextCursor:
            hasMore && last
              ? {
                  viewerId: context.viewerId,
                  rosterHash: context.rosterHash,
                  createdAt: last.cursorCreatedAt,
                  threadId: last.id,
                }
              : null,
        }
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

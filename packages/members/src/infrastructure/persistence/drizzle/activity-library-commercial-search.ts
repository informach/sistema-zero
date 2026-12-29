import {
  type ActivityLibraryCommercialSearch,
  ActivityLibraryCommercialSearchPageSchema,
} from '@sistemazero/core/activity-library'
import { and, asc, eq, exists, gt, isNotNull, sql } from 'drizzle-orm'
import { ActivityLibraryCommercialUnavailableError } from '../../../domain/activity-library/errors'
import type { Database } from './db'
import { activities, activityLibraries } from './schema'

/** Uma página de nomes publicáveis, com orçamento desde antes do pool; não é qualificação de preço. */
export async function searchCommercialActivityLibraries(
  db: Database,
  clock: () => Date,
  request: ActivityLibraryCommercialSearch,
) {
  const started = clock().getTime()
  let last = started
  const current = () => {
    const at = clock().getTime()
    if (!Number.isFinite(at) || !Number.isFinite(started) || at < last || at >= started + 2000)
      throw new ActivityLibraryCommercialUnavailableError()
    last = at
    return at
  }
  try {
    const result = await db.transaction(
      async (tx) => {
        const remaining = Math.ceil(started + 2000 - current())
        await tx.execute(
          sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
        )
        current()
        const available = tx
          .select({ id: activities.id })
          .from(activities)
          .where(
            and(
              eq(activities.libraryId, activityLibraries.id),
              isNotNull(activities.currentRevisionId),
            ),
          )
          .limit(1)
        const rows = await tx
          .select({
            libraryId: activityLibraries.id,
            slug: activityLibraries.slug,
            title: activityLibraries.title,
            metadataVersion: activityLibraries.version,
          })
          .from(activityLibraries)
          .where(
            and(
              eq(activityLibraries.state, 'published'),
              exists(available),
              request.afterLibraryId ? gt(activityLibraries.id, request.afterLibraryId) : undefined,
              request.query
                ? sql`(strpos(lower(${activityLibraries.title}),lower(${request.query}))>0 or strpos(${activityLibraries.slug},lower(${request.query}))>0)`
                : undefined,
            ),
          )
          .orderBy(asc(activityLibraries.id))
          .limit(request.limit + 1)
        current()
        const libraries = rows.slice(0, request.limit)
        return ActivityLibraryCommercialSearchPageSchema.parse({
          request,
          libraries,
          nextLibraryId: rows.length > request.limit ? (libraries.at(-1)?.libraryId ?? null) : null,
        })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    current()
    return result
  } catch {
    throw new ActivityLibraryCommercialUnavailableError()
  }
}

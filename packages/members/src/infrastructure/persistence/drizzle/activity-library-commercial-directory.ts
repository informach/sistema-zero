import {
  ActivityLibraryCommercialAnswerSchema,
  type ActivityLibraryCommercialQuery,
  activityLibraryCommercialIdentityText,
} from '@sistemazero/core/activity-library'
import { sha256Hex } from '@sistemazero/core/security'
import { and, eq, exists, inArray, isNotNull, sql } from 'drizzle-orm'
import { ActivityLibraryCommercialUnavailableError } from '../../../domain/activity-library/errors'
import type { Database } from './db'
import { activities, activityLibraries } from './schema'

/** Cabeçalho e existência de atividade vigente pertencem ao mesmo snapshot de uma única instrução. */
export async function readCommercialActivityLibraries(
  db: Database,
  clock: () => Date,
  request: ActivityLibraryCommercialQuery,
) {
  const started = clock().getTime()
  if (!Number.isFinite(started)) throw new ActivityLibraryCommercialUnavailableError()
  let last = started
  const assertCurrent = () => {
    const at = clock().getTime()
    if (!Number.isFinite(at) || at < last || at >= started + 2000)
      throw new ActivityLibraryCommercialUnavailableError()
    last = at
  }
  try {
    const result = await db.transaction(
      async (tx) => {
        assertCurrent()
        const remaining = Math.max(1, Math.ceil(started + 2000 - last))
        await tx.execute(
          sql`select set_config('statement_timeout', ${`${remaining}ms`}, true), set_config('lock_timeout', ${`${remaining}ms`}, true)`,
        )
        assertCurrent()
        const currentActivities = tx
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
            sellable: sql<boolean>`${eq(activityLibraries.state, 'published')} and ${exists(currentActivities)}`,
          })
          .from(activityLibraries)
          .where(
            inArray(request.by === 'id' ? activityLibraries.id : activityLibraries.slug, [
              ...request.values,
            ]),
          )
        assertCurrent()
        const selected = new Map(
          rows.map((row) => [request.by === 'id' ? row.libraryId : row.slug, row]),
        )
        const result = ActivityLibraryCommercialAnswerSchema.parse({
          request,
          checkedAt: new Date(started).toISOString(),
          validUntil: new Date(started + 2000).toISOString(),
          entries: request.values.map((lookupKey) => {
            const row = selected.get(lookupKey)
            if (!row) return { lookupKey, library: null, sellable: false }
            const identity = {
              libraryId: row.libraryId,
              slug: row.slug,
              title: row.title,
              metadataVersion: row.metadataVersion,
            }
            return {
              lookupKey,
              library: {
                ...identity,
                fingerprint: sha256Hex(activityLibraryCommercialIdentityText(identity)),
              },
              sellable: row.sellable,
            }
          }),
        })
        assertCurrent()
        return result
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    assertCurrent()
    return result
  } catch {
    // A consulta privada nunca publica parâmetros SQL ou transforma falha em biblioteca ausente.
    throw new ActivityLibraryCommercialUnavailableError()
  }
}

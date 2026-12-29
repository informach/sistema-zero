import { and, eq, inArray, isNotNull, isNull } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import type { CreationTool } from '../../../domain/creations/creation'
import {
  type CreationSqlStoreSelection,
  creationStoreSubject,
  LEGACY_CREATION_STORE,
} from './creation-sql-store'
import type { Database } from './db'

export const aliveCommittedCreations = (
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
) => {
  const creations = selection.tables.creations
  return and(
    creationStoreSubject(selection, 'creations'),
    isNull(creations.deletedAt),
    isNotNull(creations.storageRef),
  )
}

export async function readCreationDraftStateRows(
  store: Pick<Database, 'select'>,
  userId: string,
  tool: CreationTool,
  itemIds: readonly string[],
  audience: CourseAudience,
  selection: CreationSqlStoreSelection = LEGACY_CREATION_STORE,
) {
  const creations = selection.tables.creations
  if (!itemIds.length) return []
  return store
    .select({
      itemId: creations.itemId,
      fingerprint: creations.contentFingerprint,
      syncedAt: creations.syncedAt,
      accountId: creations.accountId,
      formatVersion: creations.formatVersion,
    })
    .from(creations)
    .where(
      and(
        eq(creations.userId, userId),
        eq(creations.audience, audience),
        eq(creations.tool, tool),
        inArray(creations.itemId, [...itemIds]),
        aliveCommittedCreations(selection),
      ),
    )
}

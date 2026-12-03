import { and, eq, inArray, isNotNull, isNull } from 'drizzle-orm'
import type { CourseAudience } from '../../../domain/course/course'
import type { CreationTool } from '../../../domain/creations/creation'
import type { Database } from './db'
import { creations } from './schema'

export const aliveCommittedCreations = () =>
  and(isNull(creations.deletedAt), isNotNull(creations.storageRef))

export async function readCreationDraftStateRows(
  store: Pick<Database, 'select'>,
  userId: string,
  tool: CreationTool,
  itemIds: readonly string[],
  audience: CourseAudience,
) {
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
        aliveCommittedCreations(),
      ),
    )
}

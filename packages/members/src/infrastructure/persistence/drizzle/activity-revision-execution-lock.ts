import { eq } from 'drizzle-orm'
import { ActivityAccessDeniedError } from '../../../domain/activity-library/errors'
import type { DrizzleActivityLibraryRepository } from './activity-library.repository'
import type { Database } from './db'
import { activities, activityLibraries, activityRevisions } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Same library → activity order as publish/withdraw. Read withdrawal AFTER obtaining the lock. */
export async function lockRevisionParents(
  tx: Tx,
  revisionId: string,
  beforeSql: () => Promise<void>,
) {
  await beforeSql()
  const [revision] = await tx
    .select({ activityId: activityRevisions.activityId, libraryId: activityRevisions.libraryId })
    .from(activityRevisions)
    .where(eq(activityRevisions.id, revisionId))
  if (!revision) throw new ActivityAccessDeniedError()
  await beforeSql()
  await tx
    .select({ id: activityLibraries.id })
    .from(activityLibraries)
    .where(eq(activityLibraries.id, revision.libraryId))
    .for('share')
  await beforeSql()
  await tx
    .select({ id: activities.id })
    .from(activities)
    .where(eq(activities.id, revision.activityId))
    .for('share')
}

export async function lockActivityExecution(
  tx: Tx,
  library: Pick<DrizzleActivityLibraryRepository, 'pinnedRevision'>,
  revisionId: string,
  beforeSql: () => Promise<void>,
) {
  await lockRevisionParents(tx, revisionId, beforeSql)
  const pinned = await library.pinnedRevision(revisionId, tx, beforeSql)
  if (!pinned) throw new ActivityAccessDeniedError()
  return pinned
}

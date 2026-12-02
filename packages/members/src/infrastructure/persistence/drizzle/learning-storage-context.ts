import { ForbiddenError } from '@sistemazero/core/http'
import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import { LearnerProfileConflictError } from '../../../domain/learning/learner-profile.errors'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../../domain/learning/learning-storage-window'
import { lockCanonicalLearnerProfile } from './canonical-learner-profile'
import type { Database } from './db'
import { accountDeletionFences, adultRemovalPeerReceipts, canonicalLearnerProfiles } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

async function assertLifecycle(tx: Transaction, identity: LearningStorageIdentity) {
  if (identity.kind === 'adult_account') {
    const [fence] = await tx
      .select()
      .from(accountDeletionFences)
      .where(eq(accountDeletionFences.accountId, identity.accountId))
      .limit(1)
    if (fence) throw new ForbiddenError('Esta conta foi excluída.')
    // This terminal receipt belongs only to adult_account, never to its creator's learners.
    const [removed] = await tx
      .select({ operationId: adultRemovalPeerReceipts.operationId })
      .from(adultRemovalPeerReceipts)
      .where(eq(adultRemovalPeerReceipts.targetAccountId, identity.accountId))
      .limit(1)
    if (removed) throw new ForbiddenError('Este acesso adulto foi encerrado.')
  } else {
    const [profile] = await tx
      .select()
      .from(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, identity.profileId))
      .limit(1)
    if (
      profile &&
      (profile.deletedAt || profile.creatorAccountSnapshotId !== identity.creatorAccountSnapshotId)
    )
      throw new LearnerProfileConflictError()
  }
}

/** Local lifecycle only. The authenticated boundary supplies the scope; this is not a license check. */
export async function withLearningStorageRead<T>(
  db: Database,
  input: LearningStorageContext,
  clock: () => Date,
  work: (tx: Transaction, identity: LearningStorageIdentity) => Promise<T>,
): Promise<T> {
  const current = captureLearningStorageWindow(input, clock)
  return db.transaction(
    async (tx) => {
      current.assertCurrent()
      await assertLifecycle(tx, current.identity)
      const result = await work(tx, current.identity)
      current.assertCurrent()
      return result
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  )
}

/** No HTTP under locks; the Auth window survives through the SQL effect and final check. */
export async function withLearningStorageWrite<T>(
  db: Database,
  input: LearningStorageContext,
  clock: () => Date,
  work: (tx: Transaction, identity: LearningStorageIdentity, at: Date) => Promise<T>,
): Promise<T> {
  const current = captureLearningStorageWindow(input, clock),
    identity = current.identity
  try {
    return await db.transaction(async (tx) => {
      const currentAt = current.assertCurrent()
      const remaining = Math.max(1, Math.ceil(current.deadline - currentAt))
      await tx.execute(sql`select set_config('lock_timeout', ${`${remaining}ms`}, true)`)
      if (identity.kind === 'learner_profile') {
        await lockCanonicalLearnerProfile(
          tx,
          {
            profileId: identity.profileId,
            creatorAccountSnapshotId: identity.creatorAccountSnapshotId,
          },
          current.started,
        )
      } else {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${identity.accountId}`},0))`,
        )
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${identity.accountId}`},0))`,
        )
      }
      current.assertCurrent()
      await assertLifecycle(tx, identity)
      const result = await work(tx, identity, current.started)
      current.assertCurrent()
      return result
    })
  } catch (cause) {
    if (transientSqlFailure(cause)) throw new LearningIdentityUnavailableError()
    throw cause
  }
}

import type {
  LearningStorageContext,
  LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import { LearnerProfileConflictError } from '../../../domain/learning/learner-profile.errors'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../../domain/learning/learning-storage-window'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import { lockCanonicalLearnerProfile } from './canonical-learner-profile'
import type { Database } from './db'
import { canonicalLearnerProfiles } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Revalida a janela original e rearma os dois timeouts antes da próxima instrução SQL. */
export type LearningStorageSqlBudget = () => Promise<void>

function sqlBudget(
  tx: Transaction,
  current: ReturnType<typeof captureLearningStorageWindow>,
): LearningStorageSqlBudget {
  return async () => {
    const remaining = Math.max(1, Math.ceil(current.deadline - current.assertCurrent()))
    await tx.execute(sql`select set_config('statement_timeout', ${`${remaining}ms`}, true),
      set_config('lock_timeout', ${`${remaining}ms`}, true)`)
    current.assertCurrent()
  }
}

async function assertLifecycle(tx: Transaction, identity: LearningStorageIdentity) {
  if (identity.kind === 'adult_account') {
    await assertAdultNamespaceOpen(tx, identity.accountId)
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
  work: (
    tx: Transaction,
    identity: LearningStorageIdentity,
    budget: LearningStorageSqlBudget,
  ) => Promise<T>,
): Promise<T> {
  const current = captureLearningStorageWindow(input, clock)
  try {
    return await db.transaction(
      async (tx) => {
        const budget = sqlBudget(tx, current)
        await budget()
        await assertLifecycle(tx, current.identity)
        current.assertCurrent()
        const result = await work(tx, current.identity, budget)
        current.assertCurrent()
        return result
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  } catch (cause) {
    if (transientSqlFailure(cause)) throw new LearningIdentityUnavailableError()
    throw cause
  }
}

/** No HTTP under locks; the Auth window survives through the SQL effect and final check. */
export async function withLearningStorageWrite<T>(
  db: Database,
  input: LearningStorageContext,
  clock: () => Date,
  work: (
    tx: Transaction,
    identity: LearningStorageIdentity,
    at: Date,
    budget: LearningStorageSqlBudget,
  ) => Promise<T>,
): Promise<T> {
  const current = captureLearningStorageWindow(input, clock),
    identity = current.identity
  try {
    return await db.transaction(async (tx) => {
      const budget = sqlBudget(tx, current)
      await budget()
      if (identity.kind === 'learner_profile') {
        await lockCanonicalLearnerProfile(
          tx,
          {
            profileId: identity.profileId,
            creatorAccountSnapshotId: identity.creatorAccountSnapshotId,
          },
          current.started,
          budget,
        )
      } else {
        await budget()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${identity.accountId}`},0))`,
        )
        await budget()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${identity.accountId}`},0))`,
        )
      }
      await budget()
      await assertLifecycle(tx, identity)
      current.assertCurrent()
      const result = await work(tx, identity, current.started, budget)
      current.assertCurrent()
      return result
    })
  } catch (cause) {
    if (transientSqlFailure(cause)) throw new LearningIdentityUnavailableError()
    throw cause
  }
}

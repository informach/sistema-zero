import { InstantSchema } from '@sistemazero/core/contracts'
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
import { institutionalProfileProvenance } from './institutional-profile-provenance'
import { canonicalLearnerProfiles } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Revalida a janela original e rearma os dois timeouts antes da próxima instrução SQL. */
export type LearningStorageSqlBudget = (validUntil?: string) => Promise<void>

function sqlBudget(tx: Transaction, current: ReturnType<typeof captureLearningStorageWindow>) {
  let deadline = current.deadline,
    closed = false
  const assertCurrent = () => {
    const at = current.assertCurrent()
    if (closed || at >= deadline) {
      closed = true
      throw new LearningIdentityUnavailableError()
    }
    return at
  }
  const beforeSql: LearningStorageSqlBudget = async (validUntil) => {
    if (validUntil !== undefined) {
      const parsed = InstantSchema.safeParse(validUntil),
        end = parsed.success ? Date.parse(parsed.data) : NaN
      if (!Number.isFinite(end)) {
        closed = true
        throw new LearningIdentityUnavailableError()
      }
      deadline = Math.min(deadline, end)
    }
    const remaining = Math.max(1, Math.ceil(deadline - assertCurrent()))
    await tx.execute(sql`select set_config('statement_timeout', ${`${remaining}ms`}, true),
      set_config('lock_timeout', ${`${remaining}ms`}, true)`)
    assertCurrent()
  }
  return { beforeSql, assertCurrent }
}

async function assertLifecycle(
  tx: Transaction,
  identity: LearningStorageIdentity,
  authCreatedAtUTC6?: string,
  beforeSql: LearningStorageSqlBudget = async () => {},
) {
  if (identity.kind === 'adult_account') {
    await assertAdultNamespaceOpen(tx, identity.accountId)
  } else {
    const [profile] = await tx
      .select({
        deletedAt: canonicalLearnerProfiles.deletedAt,
        creatorAccountSnapshotId: canonicalLearnerProfiles.creatorAccountSnapshotId,
      })
      .from(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, identity.profileId))
      .limit(1)
    if (
      profile &&
      (profile.deletedAt || profile.creatorAccountSnapshotId !== identity.creatorAccountSnapshotId)
    )
      throw new LearnerProfileConflictError()
    if (identity.creatorAccountSnapshotId === null) {
      if (!authCreatedAtUTC6) throw new LearningIdentityUnavailableError()
      const expected = institutionalProfileProvenance(identity, authCreatedAtUTC6)
      await beforeSql()
      const [origin] = await tx
        .select({ fingerprint: canonicalLearnerProfiles.institutionOriginSha256 })
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, identity.profileId))
        .limit(1)
      if (origin && origin.fingerprint !== expected.institutionOriginSha256)
        throw new LearnerProfileConflictError()
    }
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
        const guard = sqlBudget(tx, current),
          budget = guard.beforeSql
        await budget()
        await assertLifecycle(
          tx,
          current.identity,
          current.context.kind === 'learner_profile'
            ? current.context.scope.authCreatedAtUTC6
            : undefined,
          budget,
        )
        guard.assertCurrent()
        const result = await work(tx, current.identity, budget)
        guard.assertCurrent()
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
      const guard = sqlBudget(tx, current),
        budget = guard.beforeSql
      await budget()
      if (identity.kind === 'learner_profile') {
        const birth =
          current.context.kind === 'learner_profile'
            ? current.context.scope.authCreatedAtUTC6
            : undefined
        const provenance = (() => {
          if (identity.creatorAccountSnapshotId !== null)
            return {
              profileId: identity.profileId,
              creatorAccountSnapshotId: identity.creatorAccountSnapshotId,
            }
          if (!birth) throw new LearningIdentityUnavailableError()
          return { ...identity, authCreatedAtUTC6: birth }
        })()
        await lockCanonicalLearnerProfile(tx, provenance, current.started, budget)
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
      await assertLifecycle(
        tx,
        identity,
        current.context.kind === 'learner_profile'
          ? current.context.scope.authCreatedAtUTC6
          : undefined,
        budget,
      )
      guard.assertCurrent()
      const result = await work(tx, identity, current.started, budget)
      guard.assertCurrent()
      return result
    })
  } catch (cause) {
    if (transientSqlFailure(cause)) throw new LearningIdentityUnavailableError()
    throw cause
  }
}

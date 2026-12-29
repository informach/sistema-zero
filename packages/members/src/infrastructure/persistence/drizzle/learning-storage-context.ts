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
import { hasLearnerProfileErasureFence } from './learner-profile-erasure-state'
import { canonicalLearnerProfiles } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Revalida a janela original e rearma os dois timeouts antes da próxima instrução SQL. */
export type LearningStorageSqlBudget = (validUntil?: string) => Promise<void>

function sqlBudget(tx: Transaction, current: ReturnType<typeof captureLearningStorageWindow>) {
  let closed = false
  const assertCurrent = () => {
    if (closed) throw new LearningIdentityUnavailableError()
    return current.assertCurrent()
  }
  const beforeSql: LearningStorageSqlBudget = async (validUntil) => {
    if (validUntil !== undefined) {
      const parsed = InstantSchema.safeParse(validUntil)
      if (!parsed.success) {
        closed = true
        throw new LearningIdentityUnavailableError()
      }
      current.restrictUntil(parsed.data)
    }
    assertCurrent()
    const remaining = current.remainingMs()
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
    if (await hasLearnerProfileErasureFence(tx, identity.profileId, beforeSql))
      throw new LearnerProfileConflictError()
    await beforeSql()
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
    const result = await db.transaction(
      async (tx) => {
        const guard = sqlBudget(tx, current),
          budget = guard.beforeSql
        await budget()
        await assertLifecycle(tx, current.identity, current.authCreatedAtUTC6, budget)
        guard.assertCurrent()
        const result = await work(tx, current.identity, budget)
        guard.assertCurrent()
        return result
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    current.assertCurrent()
    return result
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
  expiredAfterCommit?: () => LearningIdentityUnavailableError,
): Promise<T> {
  const current = captureLearningStorageWindow(input, clock),
    identity = current.identity
  try {
    const result = await db.transaction(async (tx) => {
      const guard = sqlBudget(tx, current),
        budget = guard.beforeSql
      await budget()
      if (identity.kind === 'learner_profile') {
        const birth = current.authCreatedAtUTC6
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
      // O perfil já foi conferido sob a trava canônica acima, inclusive sua cerca de exclusão.
      if (identity.kind === 'adult_account')
        await assertLifecycle(tx, identity, current.authCreatedAtUTC6, budget)
      guard.assertCurrent()
      const result = await work(tx, identity, current.started, budget)
      guard.assertCurrent()
      return result
    })
    // Só uma transação resolvida confirma o COMMIT. Uma falha dentro da transação,
    // no transporte ou na resposta do banco nunca entra na reconciliação.
    try {
      current.assertCurrent()
    } catch (error) {
      if (
        expiredAfterCommit &&
        identity.kind === 'learner_profile' &&
        error instanceof LearningIdentityUnavailableError &&
        clock().getTime() >= current.deadline
      )
        throw expiredAfterCommit()
      throw error
    }
    return result
  } catch (cause) {
    if (transientSqlFailure(cause)) throw new LearningIdentityUnavailableError()
    throw cause
  }
}

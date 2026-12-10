import {
  AccountCreatedLearnerStorageIdentitySchema,
  type LearnerStorageIdentity,
  LearnerStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import {
  captureGuardianActionWindow,
  type GuardianActionAuthorization,
} from '../../../domain/guardians/guardian-action-authorization'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import { ParentAuthorityUnavailableError } from '../../../domain/parent-controls/errors'
import { isAdultNamespaceClosed } from './adult-namespace-lifecycle'
import { lockExistingCanonicalLearnerProfile } from './canonical-learner-profile'
import { assertCanonicalConversationSource } from './conversation-source-control'
import type { Database } from './db'
import { readInstitutionalSubjectOn } from './institutional-subject-origin'
import { withPrivateLearningStorage } from './private-learning-storage'
import { canonicalLearnerProfiles } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** The guardian is the current authorizer, never the child's historical storage origin. */
export async function withGuardianConversationWrite<T>(
  db: Database,
  input: GuardianActionAuthorization,
  clock: () => Date,
  work: (
    tx: Transaction,
    identity: Extract<LearnerStorageIdentity, { kind: 'learner_profile' }>,
  ) => Promise<T>,
): Promise<T> {
  const current = captureGuardianActionWindow(input, 'communicate', clock),
    scope = current.authorization
  return withPrivateLearningStorage(() =>
    db.transaction(async (tx) => {
      const remaining = Math.max(1, Date.parse(scope.validUntil) - current.assertCurrent())
      await tx.execute(sql`select set_config('statement_timeout',${`${remaining}ms`},true)`)
      const [profile] = await tx
        .select()
        .from(canonicalLearnerProfiles)
        .where(eq(canonicalLearnerProfiles.profileId, scope.profileId))
      if (!profile) throw new LearningSubjectClassificationRequiredError()
      for (const accountId of [
        ...new Set([
          scope.actor.userId,
          ...(profile.creatorAccountSnapshotId === null ? [] : [profile.creatorAccountSnapshotId]),
        ]),
      ].sort())
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${accountId}`},0))`,
        )
      current.assertCurrent()
      if (await isAdultNamespaceClosed(tx, scope.actor.userId))
        throw new ContentNotFoundError('Perfil não encontrado.')
      let identity: LearnerStorageIdentity
      if (profile.creatorAccountSnapshotId === null) {
        const origin = await readInstitutionalSubjectOn(tx, scope.profileId)
        await lockExistingCanonicalLearnerProfile(tx, {
          ...origin.identity,
          authCreatedAtUTC6: origin.authCreatedAtUTC6,
        })
        identity = origin.identity
      } else {
        const accountCreated = AccountCreatedLearnerStorageIdentitySchema.parse({
          kind: 'learner_profile',
          profileId: scope.profileId,
          creatorAccountSnapshotId: profile.creatorAccountSnapshotId,
        })
        await lockExistingCanonicalLearnerProfile(tx, accountCreated)
        identity = accountCreated
      }
      await assertCanonicalConversationSource(tx)
      current.assertCurrent()
      const result = await work(tx, identity)
      current.assertCurrent()
      return result
    }),
  )
}

/** Guardian reporting only: reads durable Members identity, never materializes it or invents Study SID. */
export async function withGuardianLearningRead<T>(
  db: Database,
  input: GuardianActionAuthorization,
  clock: () => Date,
  work: (
    tx: Transaction,
    identity: LearnerStorageIdentity,
    beforeSql: () => Promise<void>,
  ) => Promise<T>,
): Promise<T> {
  return withGuardianSubjectRead(db, input, 'read_progress', clock, work)
}

/** Purpose is fixed by each server reader; neither a caller option nor a Study context. */
export async function withGuardianSubjectRead<T>(
  db: Database,
  input: GuardianActionAuthorization,
  permission: 'read_progress' | 'communicate',
  clock: () => Date,
  work: (
    tx: Transaction,
    identity: LearnerStorageIdentity,
    beforeSql: () => Promise<void>,
  ) => Promise<T>,
): Promise<T> {
  const current = captureGuardianActionWindow(input, permission, clock),
    scope = current.authorization
  try {
    return await db.transaction(
      async (tx) => {
        const beforeSql = async () => {
          const remaining = Math.max(
            1,
            Math.floor(Date.parse(scope.validUntil) - current.assertCurrent()),
          )
          await tx.execute(
            sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
          )
          current.assertCurrent()
        }
        await beforeSql()
        if (await isAdultNamespaceClosed(tx, scope.actor.userId))
          throw new ContentNotFoundError('Perfil não encontrado.')
        await beforeSql()
        const [profile] = await tx
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, scope.profileId))
        if (!profile) throw new LearningSubjectClassificationRequiredError()
        if (profile.deletedAt) throw new ContentNotFoundError('Perfil não encontrado.')
        const identity =
          profile.creatorAccountSnapshotId === null
            ? (await readInstitutionalSubjectOn(tx, profile.profileId)).identity
            : LearnerStorageIdentitySchema.parse({
                kind: 'learner_profile',
                profileId: profile.profileId,
                creatorAccountSnapshotId: profile.creatorAccountSnapshotId,
              })
        const result = await work(tx, identity, beforeSql)
        current.assertCurrent()
        return result
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  } catch (cause) {
    if (transientSqlFailure(cause)) throw new ParentAuthorityUnavailableError()
    return withPrivateLearningStorage(() => Promise.reject(cause))
  }
}

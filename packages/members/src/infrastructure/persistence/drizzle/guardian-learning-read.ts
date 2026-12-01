import {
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
import type { Database } from './db'
import { accountDeletionFences, canonicalLearnerProfiles } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Guardian reporting only: reads durable Members identity, never materializes it or invents Study SID. */
export async function withGuardianLearningRead<T>(
  db: Database,
  input: GuardianActionAuthorization,
  clock: () => Date,
  work: (tx: Transaction, identity: LearnerStorageIdentity) => Promise<T>,
): Promise<T> {
  const current = captureGuardianActionWindow(input, 'read_progress', clock),
    scope = current.authorization
  try {
    return await db.transaction(
      async (tx) => {
        const checkedAt = current.assertCurrent(),
          remaining = Math.max(1, Date.parse(scope.validUntil) - checkedAt)
        await tx.execute(sql`select set_config('statement_timeout',${`${remaining}ms`},true)`)
        const [actorFence] = await tx
          .select({ id: accountDeletionFences.accountId })
          .from(accountDeletionFences)
          .where(eq(accountDeletionFences.accountId, scope.actor.userId))
        if (actorFence) throw new ContentNotFoundError('Perfil não encontrado.')
        const [profile] = await tx
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, scope.profileId))
        if (!profile) throw new LearningSubjectClassificationRequiredError()
        if (profile.deletedAt) throw new ContentNotFoundError('Perfil não encontrado.')
        const identity = LearnerStorageIdentitySchema.parse({
          kind: 'learner_profile',
          profileId: profile.profileId,
          creatorAccountSnapshotId: profile.creatorAccountSnapshotId,
        })
        const result = await work(tx, identity)
        current.assertCurrent()
        return result
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  } catch (cause) {
    if (transientSqlFailure(cause)) throw new ParentAuthorityUnavailableError(cause)
    throw cause
  }
}

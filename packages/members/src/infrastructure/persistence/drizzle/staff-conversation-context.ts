import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import type {
  ResolvedStaffConversationAuthorization,
  StaffConversationRequest,
} from '@sistemazero/core/staff'
import { eq, sql } from 'drizzle-orm'
import {
  type StaffConversationTarget,
  StaffConversationTargetSchema,
} from '../../../domain/conversations/learning-conversation'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../../domain/conversations/staff-conversation-authorization'
import { LearnerProfileConflictError } from '../../../domain/learning/learner-profile.errors'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import { assertCanonicalConversationSource } from './conversation-source-control'
import type { Database } from './db'
import { withPrivateLearningStorage } from './private-learning-storage'
import { canonicalLearnerProfiles } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** No resource/attendance grant is inferred here. No learner actor or canonical materialization. */
export async function withStaffConversationContext<T>(
  db: Database,
  input: ResolvedStaffConversationAuthorization,
  targetInput: StaffConversationTarget,
  action: StaffConversationRequest['action'],
  clock: () => Date,
  write: boolean,
  work: (tx: Transaction, identity: LearningStorageIdentity, at: Date) => Promise<T>,
): Promise<T> {
  const window = captureStaffConversationWindow(input, action, clock),
    target = StaffConversationTargetSchema.parse(targetInput),
    staffId = window.authorization.request.actor.userId,
    subject = target.subject,
    started = new Date(window.assertCurrent())
  try {
    return await db.transaction(
      async (tx) => {
        const remaining = Math.max(1, window.deadline - window.assertCurrent())
        await tx.execute(sql`select set_config('statement_timeout', ${`${remaining}ms`}, true)`)
        let identity: LearningStorageIdentity
        if (subject.kind === 'learner_profile') {
          const [profile] = await tx
            .select()
            .from(canonicalLearnerProfiles)
            .where(eq(canonicalLearnerProfiles.profileId, subject.profileId))
          if (!profile) throw new LearningSubjectClassificationRequiredError()
          if (profile.deletedAt) throw new LearnerProfileConflictError()
          // The account-only conversation contract stays closed until its institutional cutover.
          if (profile.creatorAccountSnapshotId === null)
            throw new StaffConversationAuthorityUnavailableError()
          identity = {
            kind: 'learner_profile',
            profileId: profile.profileId,
            creatorAccountSnapshotId: profile.creatorAccountSnapshotId,
          }
        } else identity = subject
        if (write) {
          const accountIds = [
            ...new Set([
              staffId,
              identity.kind === 'learner_profile'
                ? identity.creatorAccountSnapshotId
                : identity.accountId,
            ]),
          ].sort()
          for (const id of accountIds)
            await tx.execute(
              sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${id}`},0))`,
            )
          if (identity.kind === 'learner_profile') {
            await tx.execute(
              sql`select pg_advisory_xact_lock(hashtextextended(${`learner-profile:${identity.profileId}`},0))`,
            )
            await tx.execute(
              sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${identity.profileId}`},0))`,
            )
            const [profile] = await tx
              .select()
              .from(canonicalLearnerProfiles)
              .where(eq(canonicalLearnerProfiles.profileId, identity.profileId))
              .for('update')
            if (!profile) throw new LearningSubjectClassificationRequiredError()
            if (
              profile.deletedAt ||
              profile.creatorAccountSnapshotId !== identity.creatorAccountSnapshotId
            )
              throw new LearnerProfileConflictError()
          }
        }
        for (const id of new Set([
          staffId,
          ...(identity.kind === 'adult_account' ? [identity.accountId] : []),
        ])) {
          await assertAdultNamespaceOpen(tx, id)
        }
        await assertCanonicalConversationSource(tx)
        window.assertCurrent()
        const result = await work(tx, identity, started)
        window.assertCurrent()
        return result
      },
      write ? undefined : { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  } catch (cause) {
    if (transientSqlFailure(cause)) throw new StaffConversationAuthorityUnavailableError()
    return withPrivateLearningStorage(() => Promise.reject(cause))
  }
}

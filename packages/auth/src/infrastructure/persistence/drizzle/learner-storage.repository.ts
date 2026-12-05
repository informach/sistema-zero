import {
  type LearnerStorageScopeRequest,
  LearnerStorageScopeRequestSchema,
  LearnerStorageScopeSchema,
} from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import type { LearnerStorageRepository } from '../../../domain/ports/learner-storage-repository.port'
import { StudyAuthorityUnavailableError } from '../../../domain/study-access/errors'
import type { Database } from './db'
import { readLearnerStorageProvenance } from './learner-storage-provenance'
import { profileCreationIntents } from './schema'
import { readCurrentStudentSession, readCurrentStudyAuthorization } from './study-session-state'

/** Reuses the owning current study predicates; no second authority or legacy owner fallback. */
export class DrizzleLearnerStorageRepository implements LearnerStorageRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(input: LearnerStorageScopeRequest) {
    const actor = LearnerStorageScopeRequestSchema.parse(input),
      started = this.clock().getTime()
    let deadline = started + 2000,
      last = started
    const current = () => {
      const now = this.clock().getTime()
      if (![started, now].every(Number.isFinite) || now < last || now >= deadline)
        throw new StudyAuthorityUnavailableError()
      last = now
      return now
    }
    current()
    return this.db
      .transaction(
        async (tx) => {
          const budget = async () => {
            const remaining = Math.max(1, Math.floor(deadline - current()))
            await tx.execute(sql`select set_config('statement_timeout',${`${remaining}ms`},true)`)
            current()
          }
          const at = new Date(started)
          await budget()
          const session = await readCurrentStudentSession(tx, actor.userId, actor.sessionId, at)
          const scope = session
            ? await readCurrentStudyAuthorization(
                tx,
                actor.userId,
                actor.profileId,
                session,
                at,
                async (validUntil) => {
                  if (validUntil) deadline = Math.min(deadline, validUntil.getTime())
                  await budget()
                },
              )
            : null
          let result = LearnerStorageScopeSchema.parse({ state: 'denied', actor })
          if (scope) {
            await budget()
            const [intent] = await tx
              .select({ creator: profileCreationIntents.userId })
              .from(profileCreationIntents)
              .where(eq(profileCreationIntents.profileId, actor.profileId))
              .limit(1)
            // account_user_id is retained historical provenance; another guardian never replaces it.
            if (intent && intent.creator !== scope.profile.accountUserId)
              throw new StudyAuthorityUnavailableError()
            deadline = Math.min(deadline, scope.validUntil.getTime())
            const provenance = await readLearnerStorageProvenance(
              tx,
              scope.profile.id,
              intent?.creator ?? scope.profile.accountUserId,
              budget,
            )
            result = LearnerStorageScopeSchema.parse({
              state: 'resolved',
              actor,
              verifiedActor: {
                kind: 'learner',
                actorId: actor.userId,
                sessionId: actor.sessionId,
                effectiveProfileId: scope.profile.id,
                // Current learner custody, not the authorizer's financial membership.
                familyId: scope.profile.familyId,
                // The current session reader excludes impersonation and desktop sessions.
                supportCaseId: null,
                authorizationVersion: scope.authorizationVersion,
              },
              identity: provenance.identity,
              ...(provenance.identity.creatorAccountSnapshotId === null
                ? { authCreatedAtUTC6: provenance.authCreatedAtUTC6 }
                : {}),
              authorizationVersion: scope.authorizationVersion,
              checkedAt: at.toISOString(),
              validUntil: new Date(deadline).toISOString(),
            })
          }
          current()
          return result
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      .then((result) => {
        current()
        return result
      })
      .catch(() => {
        throw new StudyAuthorityUnavailableError()
      })
  }
}

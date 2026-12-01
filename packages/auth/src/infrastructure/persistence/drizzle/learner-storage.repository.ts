import {
  type LearnerStorageScopeRequest,
  LearnerStorageScopeRequestSchema,
  LearnerStorageScopeSchema,
} from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import type { LearnerStorageRepository } from '../../../domain/ports/learner-storage-repository.port'
import { StudyAuthorityUnavailableError } from '../../../domain/study-access/errors'
import type { Database } from './db'
import { profileCreationIntents } from './schema'
import { readCurrentStudentSession, readCurrentStudyAuthorization } from './study-session-state'

/** Reuses the owning current study predicates; no second authority or legacy owner fallback. */
export class DrizzleLearnerStorageRepository implements LearnerStorageRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(input: LearnerStorageScopeRequest) {
    const actor = LearnerStorageScopeRequestSchema.parse(input)
    return this.db.transaction(
      async (tx) => {
        const at = new Date(this.clock().getTime())
        if (!Number.isFinite(at.getTime())) throw new StudyAuthorityUnavailableError()
        const session = await readCurrentStudentSession(tx, actor.userId, actor.sessionId, at)
        const scope = session
          ? await readCurrentStudyAuthorization(tx, actor.userId, actor.profileId, session, at)
          : null
        let result = LearnerStorageScopeSchema.parse({ state: 'denied', actor }),
          deadline = at.getTime() + 2000
        if (scope) {
          const [intent] = await tx
            .select({ creator: profileCreationIntents.userId })
            .from(profileCreationIntents)
            .where(eq(profileCreationIntents.profileId, actor.profileId))
            .limit(1)
          // account_user_id is retained historical provenance; another guardian never replaces it.
          if (intent && intent.creator !== scope.profile.accountUserId)
            throw new StudyAuthorityUnavailableError()
          deadline = Math.min(deadline, scope.validUntil.getTime())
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
            identity: {
              kind: 'learner_profile',
              profileId: scope.profile.id,
              creatorAccountSnapshotId: intent?.creator ?? scope.profile.accountUserId,
            },
            authorizationVersion: scope.authorizationVersion,
            checkedAt: at.toISOString(),
            validUntil: new Date(deadline).toISOString(),
          })
        }
        const completed = this.clock().getTime()
        if (!Number.isFinite(completed) || completed < at.getTime() || completed >= deadline)
          throw new StudyAuthorityUnavailableError()
        return result
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}

import {
  type LearnerLegacyAccessOriginRequest,
  LearnerLegacyAccessOriginRequestSchema,
  type LearnerLegacyAccessOriginScope,
  LearnerLegacyAccessOriginScopeSchema,
} from '@sistemazero/core/learning-identity/legacy-access-origin'
import { eq, sql } from 'drizzle-orm'
import type { LearnerLegacyAccessOriginRepository } from '../../../domain/ports/learner-legacy-access-origin.port'
import { StudyAuthorityUnavailableError } from '../../../domain/study-access/errors'
import type { Database } from './db'
import { familyAccounts, profileCreationIntents } from './schema'
import { isSqlWindowFailure } from './sql-window-failure'
import { readCurrentStudentSession, readCurrentStudyAuthorization } from './study-session-state'

/** Estudo e origem financeira V1 factual no mesmo snapshot; nenhum criador/delegador vira licença. */
export class DrizzleLearnerLegacyAccessOriginRepository
  implements LearnerLegacyAccessOriginRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(input: LearnerLegacyAccessOriginRequest): Promise<LearnerLegacyAccessOriginScope> {
    const request = LearnerLegacyAccessOriginRequestSchema.parse(input),
      start = this.clock().getTime()
    if (!Number.isFinite(start)) throw new StudyAuthorityUnavailableError()
    let deadline = start + 2_000
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (!Number.isFinite(at) || at < start || at >= deadline)
        throw new StudyAuthorityUnavailableError()
      return at
    }
    try {
      const result = await this.db.transaction(
        async (tx) => {
          await tx.execute(
            sql`select set_config('statement_timeout',${`${deadline - assertCurrent()}ms`},true)`,
          )
          const at = new Date(start),
            actor = request.actor,
            session = await readCurrentStudentSession(tx, actor.userId, actor.sessionId, at),
            scope = session
              ? await readCurrentStudyAuthorization(tx, actor.userId, actor.profileId, session, at)
              : null
          let output: LearnerLegacyAccessOriginScope
          if (scope) {
            const [intent] = await tx
              .select({ creator: profileCreationIntents.userId })
              .from(profileCreationIntents)
              .where(eq(profileCreationIntents.profileId, actor.profileId))
              .limit(1)
            if (intent && intent.creator !== scope.profile.accountUserId)
              throw new StudyAuthorityUnavailableError()
            const [family] = scope.profile.familyId
              ? await tx
                  .select({
                    familyId: familyAccounts.id,
                    legacyAccountId: familyAccounts.legacyOwnerUserId,
                    state: familyAccounts.state,
                  })
                  .from(familyAccounts)
                  .where(eq(familyAccounts.id, scope.profile.familyId))
                  .limit(1)
              : []
            if (
              scope.profile.familyId &&
              (!family || !['active', 'recovery_pending'].includes(family.state))
            )
              throw new StudyAuthorityUnavailableError()
            deadline = Math.min(deadline, scope.validUntil.getTime())
            output = LearnerLegacyAccessOriginScopeSchema.parse({
              state: 'resolved',
              request,
              identity: {
                kind: 'learner_profile',
                profileId: scope.profile.id,
                creatorAccountSnapshotId: intent?.creator ?? scope.profile.accountUserId,
              },
              authorizationVersion: scope.authorizationVersion,
              family: family
                ? { familyId: family.familyId, legacyAccountId: family.legacyAccountId }
                : null,
              checkedAt: at.toISOString(),
              validUntil: new Date(deadline).toISOString(),
            })
          } else output = LearnerLegacyAccessOriginScopeSchema.parse({ state: 'denied', request })
          assertCurrent()
          return output
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      assertCurrent()
      return result
    } catch (cause) {
      if (isSqlWindowFailure(cause)) throw new StudyAuthorityUnavailableError()
      throw cause
    }
  }
}

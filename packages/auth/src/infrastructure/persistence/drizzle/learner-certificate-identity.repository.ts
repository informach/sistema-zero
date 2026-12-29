import {
  type LearnerCertificateIdentityRequest,
  LearnerCertificateIdentityRequestSchema,
  type LearnerCertificateIdentityScope,
  LearnerCertificateIdentityScopeSchema,
} from '@sistemazero/core/learning-identity/certificate'
import { eq, sql } from 'drizzle-orm'
import type { LearnerCertificateIdentityRepository } from '../../../domain/ports/learner-certificate-identity.port'
import { StudyAuthorityUnavailableError } from '../../../domain/study-access/errors'
import type { Database } from './db'
import { profileCreationIntents } from './schema'
import { isSqlWindowFailure } from './sql-window-failure'
import { readCurrentStudentSession, readCurrentStudyAuthorization } from './study-session-state'

/** Estudo, proveniência e nome confirmado no mesmo snapshot; a conta do criador não autoriza a emissão. */
export class DrizzleLearnerCertificateIdentityRepository
  implements LearnerCertificateIdentityRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(input: LearnerCertificateIdentityRequest): Promise<LearnerCertificateIdentityScope> {
    const request = LearnerCertificateIdentityRequestSchema.parse(input),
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
          let output: LearnerCertificateIdentityScope
          if (scope) {
            const [intent] = await tx
              .select({ creator: profileCreationIntents.userId })
              .from(profileCreationIntents)
              .where(eq(profileCreationIntents.profileId, actor.profileId))
              .limit(1)
            if (intent && intent.creator !== scope.profile.accountUserId)
              throw new StudyAuthorityUnavailableError()
            deadline = Math.min(deadline, scope.validUntil.getTime())
            output = LearnerCertificateIdentityScopeSchema.parse({
              state: 'resolved',
              request,
              identity: {
                kind: 'learner_profile',
                profileId: scope.profile.id,
                creatorAccountSnapshotId: intent?.creator ?? scope.profile.accountUserId,
              },
              authorizationVersion: scope.authorizationVersion,
              certificateIdentity: {
                fullName: scope.profile.name,
                confirmed: Boolean(
                  scope.profile.identityConfirmedAt && scope.profile.publicNickname,
                ),
              },
              checkedAt: at.toISOString(),
              validUntil: new Date(deadline).toISOString(),
            })
          } else output = LearnerCertificateIdentityScopeSchema.parse({ state: 'denied', request })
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

import type { LearnerStorageScopeRequest } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { StudyAuthorityUnavailableError } from '../../../domain/study-access/errors'
import type { Database } from './db'
import { familyAccounts, profileCreationIntents } from './schema'
import { readCurrentStudentSession, readCurrentStudyAuthorization } from './study-session-state'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Common factual reads only. The owning producer retains its original window and response contract. */
export async function readLearnerLegacyOriginContext(
  tx: Tx,
  actor: LearnerStorageScopeRequest,
  at: Date,
  beforeRead: (validUntil?: Date) => Promise<void>,
) {
  await beforeRead()
  const session = await readCurrentStudentSession(tx, actor.userId, actor.sessionId, at)
  const scope = session
    ? await readCurrentStudyAuthorization(
        tx,
        actor.userId,
        actor.profileId,
        session,
        at,
        beforeRead,
      )
    : null
  if (!scope) return null
  await beforeRead(scope.validUntil)
  const [intent] = await tx
    .select({ creator: profileCreationIntents.userId })
    .from(profileCreationIntents)
    .where(eq(profileCreationIntents.profileId, actor.profileId))
    .limit(1)
  if (intent && intent.creator !== scope.profile.accountUserId)
    throw new StudyAuthorityUnavailableError()
  await beforeRead()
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
  if (scope.profile.familyId && (!family || !['active', 'recovery_pending'].includes(family.state)))
    throw new StudyAuthorityUnavailableError()
  return {
    identity: {
      kind: 'learner_profile' as const,
      profileId: scope.profile.id,
      creatorAccountSnapshotId: intent?.creator ?? scope.profile.accountUserId,
    },
    authorizationVersion: scope.authorizationVersion,
    validUntil: scope.validUntil,
    family: family ? { familyId: family.familyId, legacyAccountId: family.legacyAccountId } : null,
  }
}

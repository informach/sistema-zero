import type { LearnerStorageScopeRequest } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { StudyAuthorityUnavailableError } from '../../../domain/study-access/errors'
import type { Database } from './db'
import { readLearnerCreationIntent, readLearnerFamilyOrigin } from './learner-legacy-origin-facts'
import { institutionLearnerProfiles } from './schema'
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
  const intent = await readLearnerCreationIntent(tx, actor.profileId, () =>
    beforeRead(scope.validUntil),
  )
  if (intent && intent.creator !== scope.profile.accountUserId)
    throw new StudyAuthorityUnavailableError()
  const family = await readLearnerFamilyOrigin(tx, scope.profile.familyId, beforeRead)
  if (scope.profile.familyId && (!family || !['active', 'recovery_pending'].includes(family.state)))
    throw new StudyAuthorityUnavailableError()
  await beforeRead(scope.validUntil)
  // O id original é conservado no resgate e no encerramento da matrícula. Não confundir um
  // perfil familiar ligado a uma escola com o perfil que realmente NASCEU provisório nela.
  const [schoolOrigin] = await tx
    .select({ profileId: institutionLearnerProfiles.provisionalProfileId })
    .from(institutionLearnerProfiles)
    .where(eq(institutionLearnerProfiles.provisionalProfileId, actor.profileId))
    .limit(1)
  return {
    requiresProfileAllocation: Boolean(schoolOrigin),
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

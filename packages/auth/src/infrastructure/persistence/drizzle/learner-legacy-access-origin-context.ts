import type { LearnerStorageScopeRequest } from '@sistemazero/core/learning-identity'
import { StudyAuthorityUnavailableError } from '../../../domain/study-access/errors'
import type { Database } from './db'
import { readLearnerCreationIntent, readLearnerFamilyOrigin } from './learner-legacy-origin-facts'
import { readLearnerStorageProvenance } from './learner-storage-provenance'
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
  const provenance = await readLearnerStorageProvenance(
    tx,
    scope.profile.id,
    intent?.creator ?? scope.profile.accountUserId,
    () => beforeRead(scope.validUntil),
  )
  return {
    requiresProfileAllocation: provenance.identity.creatorAccountSnapshotId === null,
    identity: provenance.identity,
    authCreatedAtUTC6: provenance.authCreatedAtUTC6,
    authorizationVersion: scope.authorizationVersion,
    validUntil: scope.validUntil,
    family: family ? { familyId: family.familyId, legacyAccountId: family.legacyAccountId } : null,
  }
}

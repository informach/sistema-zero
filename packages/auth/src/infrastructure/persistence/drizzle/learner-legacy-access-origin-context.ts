import type { LearnerStorageScopeRequest } from '@sistemazero/core/learning-identity'
import { StudyAuthorityUnavailableError } from '../../../domain/study-access/errors'
import type { Database } from './db'
import { readLearnerCreationIntent, readLearnerFamilyOrigin } from './learner-legacy-origin-facts'
import { readLearnerStorageProvenance } from './learner-storage-provenance'
import { readCurrentLearnerAuthorization } from './study-session-state'
import { readSupportStudyScope, type SupportSessionValidator } from './support-study-scope'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/**
 * Common factual reads only. The owning producer retains its original window and response contract.
 * Suporte na área da criança (08/12/2026): sem a sessão de estudo, a sessão `kids.support` (só
 * leitura) pela mesma régua do armazenamento (`readSupportStudyScope`). Sem o validador, recusa.
 */
export async function readLearnerLegacyOriginContext(
  tx: Tx,
  actor: LearnerStorageScopeRequest,
  at: Date,
  beforeRead: (validUntil?: Date) => Promise<void>,
  support?: SupportSessionValidator,
) {
  await beforeRead()
  const learner = await readCurrentLearnerAuthorization(
    tx,
    actor.userId,
    actor.profileId,
    actor.sessionId,
    at,
    beforeRead,
  )
  const scope = learner ?? (await readSupportStudyScope(tx, support, actor, at, beforeRead))
  if (!scope) return null
  const intent = await readLearnerCreationIntent(tx, actor.profileId, () =>
    beforeRead(scope.validUntil),
  )
  if (intent && intent.creator !== scope.profile.accountUserId)
    throw new StudyAuthorityUnavailableError()
  const family = await readLearnerFamilyOrigin(tx, scope.profile.familyId, beforeRead)
  // Titularidade própria não desaparece com a família financeira. O namespace antigo só
  // localiza fontes históricas; o Members continua conferindo licença, período e alocação.
  if (
    scope.profile.familyId &&
    (!family ||
      (!['active', 'recovery_pending'].includes(family.state) &&
        learner?.authorityKind !== 'owner'))
  )
    throw new StudyAuthorityUnavailableError()
  await beforeRead(scope.validUntil)
  const provenance = await readLearnerStorageProvenance(
    tx,
    scope.profile.id,
    intent?.creator ?? scope.profile.accountUserId,
    () => beforeRead(scope.validUntil),
  )
  return {
    requiresProfileAllocation: provenance.identity.creatorAccountSnapshotId === null || !!intent,
    identity: provenance.identity,
    authCreatedAtUTC6: provenance.authCreatedAtUTC6,
    authorizationVersion: scope.authorizationVersion,
    validUntil: scope.validUntil,
    family: family ? { familyId: family.familyId, legacyAccountId: family.legacyAccountId } : null,
  }
}

import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { eq } from 'drizzle-orm'
import { CanonicalRetirementUnavailableError } from '../../../domain/creations/canonical-retirement.errors'
import { lockCanonicalSubject } from './canonical-subject-lock'
import type { Database } from './db'
import { canonicalLearnerProfiles } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
export function retirementIdentity(row: {
  subjectKind: 'adult_account' | 'learner_profile'
  userId: string
  accountId: string
}): LearningStorageIdentity {
  if (row.subjectKind === 'adult_account') {
    if (row.userId !== row.accountId) throw new CanonicalRetirementUnavailableError()
    return { kind: 'adult_account', accountId: row.userId }
  }
  return { kind: 'learner_profile', profileId: row.userId, creatorAccountSnapshotId: row.accountId }
}
/** Apenas travas: a intenção da fila já foi aceita; não cria perfil nem reabre aprendizagem encerrada. */
export async function lockRetirementOwner(tx: Tx, subject: LearningStorageIdentity) {
  await lockCanonicalSubject(tx, subject)
  if (subject.kind === 'learner_profile') {
    const [profile] = await tx
      .select({ creator: canonicalLearnerProfiles.creatorAccountSnapshotId })
      .from(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, subject.profileId))
    if (!profile || profile.creator !== subject.creatorAccountSnapshotId)
      throw new CanonicalRetirementUnavailableError()
  }
}

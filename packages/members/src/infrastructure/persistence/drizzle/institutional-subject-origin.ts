import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, eq, isNull } from 'drizzle-orm'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { Database } from './db'
import { canonicalLearnerProfiles } from './schema'

/** The caller holds the qualified storage window. No inferred owner or financial authority. */
export async function institutionalSubjectOriginOn(
  tx: Pick<Database, 'select'>,
  identity: LearningStorageIdentity,
) {
  if (identity.kind !== 'learner_profile' || identity.creatorAccountSnapshotId !== null) return {}
  const [row] = await tx
    .select({ hash: canonicalLearnerProfiles.institutionOriginSha256 })
    .from(canonicalLearnerProfiles)
    .where(
      and(
        eq(canonicalLearnerProfiles.profileId, identity.profileId),
        isNull(canonicalLearnerProfiles.creatorAccountSnapshotId),
        eq(canonicalLearnerProfiles.originInstitutionId, identity.provenance.institutionId),
        eq(canonicalLearnerProfiles.originRegistrationId, identity.provenance.registrationId),
      ),
    )
  if (!row?.hash) throw new LearningConflictError()
  return { institutionOriginSha256: row.hash }
}

/** Data provenance for a profile already authorized by its calling domain. Grants no authority. */
export async function institutionalProfileOriginOn(
  tx: Pick<Database, 'select'>,
  profileId: string,
  creator: string | null,
) {
  if (creator !== null) return {}
  const [row] = await tx
    .select({ hash: canonicalLearnerProfiles.institutionOriginSha256 })
    .from(canonicalLearnerProfiles)
    .where(
      and(
        eq(canonicalLearnerProfiles.profileId, profileId),
        isNull(canonicalLearnerProfiles.creatorAccountSnapshotId),
      ),
    )
  if (!row?.hash) throw new LearningConflictError()
  return { institutionOriginSha256: row.hash }
}

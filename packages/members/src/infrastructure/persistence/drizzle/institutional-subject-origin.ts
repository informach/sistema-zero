import {
  InstitutionalLearnerStorageIdentitySchema,
  type LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { and, eq, isNull, sql } from 'drizzle-orm'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { lockExistingCanonicalLearnerProfile } from './canonical-learner-profile'
import type { Database } from './db'
import { institutionalProfileProvenance } from './institutional-profile-provenance'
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

/** Data lock only; the calling domain retains current session, license and purpose authority. */
export async function readInstitutionalSubjectOn(tx: Pick<Database, 'select'>, profileId: string) {
  const [row] = await tx
    .select({
      creator: canonicalLearnerProfiles.creatorAccountSnapshotId,
      hash: canonicalLearnerProfiles.institutionOriginSha256,
      institutionId: canonicalLearnerProfiles.originInstitutionId,
      registrationId: canonicalLearnerProfiles.originRegistrationId,
      birth: sql<
        string | null
      >`to_char(${canonicalLearnerProfiles.originAuthCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(canonicalLearnerProfiles)
    .where(eq(canonicalLearnerProfiles.profileId, profileId))
  if (!row || row.creator !== null || !row.birth) throw new LearningConflictError()
  const identity = InstitutionalLearnerStorageIdentitySchema.parse({
    kind: 'learner_profile',
    profileId,
    creatorAccountSnapshotId: null,
    provenance: {
      kind: 'institution',
      institutionId: row.institutionId,
      registrationId: row.registrationId,
    },
  })
  if (row.hash !== institutionalProfileProvenance(identity, row.birth).institutionOriginSha256)
    throw new LearningConflictError()
  return { identity, authCreatedAtUTC6: row.birth }
}

export async function lockInstitutionalSubjectOn(
  tx: Parameters<Parameters<Database['transaction']>[0]>[0],
  profileId: string,
  options: { allowDeleted?: boolean } = {},
) {
  const source = await readInstitutionalSubjectOn(tx, profileId)
  await lockExistingCanonicalLearnerProfile(
    tx,
    { ...source.identity, authCreatedAtUTC6: source.authCreatedAtUTC6 },
    options,
  )
}

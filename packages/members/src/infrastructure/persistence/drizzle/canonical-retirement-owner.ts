import {
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
import { and, eq, sql } from 'drizzle-orm'
import { CanonicalRetirementUnavailableError } from '../../../domain/creations/canonical-retirement.errors'
import { lockCanonicalSubject } from './canonical-subject-lock'
import type { Database } from './db'
import { institutionalProfileProvenance } from './institutional-profile-provenance'
import { canonicalLearnerProfiles, creationSubjectGenerations } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type RetirementOwnerRow = {
  subjectKind: 'adult_account' | 'learner_profile'
  userId: string
  accountId: string | null
}
export function retirementIdentity(
  row: RetirementOwnerRow,
  snapshot?: LearningStorageIdentity | null,
): LearningStorageIdentity {
  if (row.subjectKind === 'adult_account') {
    if (row.userId !== row.accountId) throw new CanonicalRetirementUnavailableError()
    return { kind: 'adult_account', accountId: row.userId }
  }
  if (row.accountId === null) {
    const parsed = LearningStorageIdentitySchema.safeParse(snapshot)
    if (
      !parsed.success ||
      parsed.data.kind !== 'learner_profile' ||
      parsed.data.profileId !== row.userId ||
      parsed.data.creatorAccountSnapshotId !== null
    )
      throw new CanonicalRetirementUnavailableError()
    return parsed.data
  }
  return { kind: 'learner_profile', profileId: row.userId, creatorAccountSnapshotId: row.accountId }
}
/** Maintenance reads the original registry, never a present guardian or an account fallback. */
export async function readRetirementIdentity(tx: Tx, row: RetirementOwnerRow) {
  if (row.accountId !== null) return retirementIdentity(row)
  if (row.subjectKind !== 'learner_profile') throw new CanonicalRetirementUnavailableError()
  const [profile] = await tx
    .select({
      creatorAccountSnapshotId: canonicalLearnerProfiles.creatorAccountSnapshotId,
      originInstitutionId: canonicalLearnerProfiles.originInstitutionId,
      originRegistrationId: canonicalLearnerProfiles.originRegistrationId,
      institutionOriginSha256: canonicalLearnerProfiles.institutionOriginSha256,
      originAuthCreatedAt: sql<
        string | null
      >`to_char(${canonicalLearnerProfiles.originAuthCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(canonicalLearnerProfiles)
    .where(eq(canonicalLearnerProfiles.profileId, row.userId))
  if (!profile || profile.creatorAccountSnapshotId !== null || !profile.originAuthCreatedAt)
    throw new CanonicalRetirementUnavailableError()
  const identity = LearningStorageIdentitySchema.parse({
    kind: 'learner_profile',
    profileId: row.userId,
    creatorAccountSnapshotId: null,
    provenance: {
      kind: 'institution',
      institutionId: profile.originInstitutionId,
      registrationId: profile.originRegistrationId,
    },
  })
  if (
    identity.kind !== 'learner_profile' ||
    identity.creatorAccountSnapshotId !== null ||
    institutionalProfileProvenance(identity, profile.originAuthCreatedAt)
      .institutionOriginSha256 !== profile.institutionOriginSha256
  )
    throw new CanonicalRetirementUnavailableError()
  return identity
}
/** Apenas travas: a intenção da fila já foi aceita; não cria perfil nem reabre aprendizagem encerrada. */
export async function lockRetirementOwner(tx: Tx, subject: LearningStorageIdentity) {
  await lockCanonicalSubject(tx, subject)
  if (subject.kind === 'learner_profile') {
    const [generation] = await tx
      .select({
        creator: creationSubjectGenerations.creatorAccountSnapshotId,
        fingerprint: creationSubjectGenerations.institutionOriginSha256,
      })
      .from(creationSubjectGenerations)
      .where(
        and(
          eq(creationSubjectGenerations.subjectKind, 'learner_profile'),
          eq(creationSubjectGenerations.subjectId, subject.profileId),
        ),
      )
    const [profile] = await tx
      .select({ creator: canonicalLearnerProfiles.creatorAccountSnapshotId })
      .from(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, subject.profileId))
    if (
      !generation ||
      generation.creator !== subject.creatorAccountSnapshotId ||
      (profile && profile.creator !== subject.creatorAccountSnapshotId)
    )
      throw new CanonicalRetirementUnavailableError()
    if (subject.creatorAccountSnapshotId === null) {
      const found = await readRetirementIdentity(tx, {
        subjectKind: subject.kind,
        userId: subject.profileId,
        accountId: null,
      })
      if (JSON.stringify(found) !== JSON.stringify(subject) || !generation.fingerprint)
        throw new CanonicalRetirementUnavailableError()
    }
  }
}

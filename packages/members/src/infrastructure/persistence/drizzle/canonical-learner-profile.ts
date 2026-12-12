import type { InstitutionalLearnerStorageIdentity } from '@sistemazero/core/learning-identity'
import { eq, inArray, or } from 'drizzle-orm'
import {
  CanonicalAccountRemovalRequiredError,
  LearnerProfileConflictError,
} from '../../../domain/learning/learner-profile.errors'
import { lockCanonicalSubject } from './canonical-subject-lock'
import { creationProfileOrigins } from './creation-profile-origin.schema'
import type { Database } from './db'
import { institutionalProfileProvenance } from './institutional-profile-provenance'
import { hasLearnerProfileErasureFence } from './learner-profile-erasure-state'
import { canonicalLearnerProfiles, kidsJourneyEarned } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type LearnerProvenance =
  | { profileId: string; creatorAccountSnapshotId: string }
  | (Omit<InstitutionalLearnerStorageIdentity, 'kind'> & { authCreatedAtUTC6: string })

async function lockCanonicalLearnerState(
  tx: Transaction,
  input: LearnerProvenance,
  beforeSql: () => Promise<void> = async () => {},
  options: { allowDeleted?: boolean } = {},
) {
  await lockCanonicalSubject(tx, { kind: 'learner_profile', ...input }, beforeSql)
  if (
    !options.allowDeleted &&
    (await hasLearnerProfileErasureFence(tx, input.profileId, beforeSql))
  )
    throw new LearnerProfileConflictError()
  const institutional =
    input.creatorAccountSnapshotId === null
      ? institutionalProfileProvenance(
          {
            kind: 'learner_profile',
            profileId: input.profileId,
            creatorAccountSnapshotId: null,
            provenance: input.provenance,
          },
          input.authCreatedAtUTC6,
        )
      : null
  await beforeSql()
  const [existing] = await tx
    .select()
    .from(canonicalLearnerProfiles)
    .where(eq(canonicalLearnerProfiles.profileId, input.profileId))
    .for('update')
  if (institutional && !existing) {
    await beforeSql()
    const [origin] = await tx
      .select()
      .from(creationProfileOrigins)
      .where(eq(creationProfileOrigins.profileId, input.profileId))
    if (
      origin &&
      (origin.origin !== 'institutional' ||
        origin.institutionOriginSha256 !== institutional.institutionOriginSha256)
    )
      throw new LearnerProfileConflictError()
  }
  await beforeSql()
  const [earned] = await tx
    .select({ accountId: kidsJourneyEarned.accountId })
    .from(kidsJourneyEarned)
    .where(eq(kidsJourneyEarned.userId, input.profileId))
  if (
    (existing?.deletedAt && !options.allowDeleted) ||
    (existing && existing.creatorAccountSnapshotId !== input.creatorAccountSnapshotId) ||
    (existing &&
      existing.institutionOriginSha256 !== (institutional?.institutionOriginSha256 ?? null)) ||
    (earned && earned.accountId !== input.creatorAccountSnapshotId)
  )
    throw new LearnerProfileConflictError()
  return existing
}

/** Auth has attested a real child. A creator's login fence cannot delete that child's identity. */
export async function lockCanonicalLearnerProfile(
  tx: Transaction,
  input: LearnerProvenance,
  now: Date,
  beforeSql: () => Promise<void> = async () => {},
) {
  const existing = await lockCanonicalLearnerState(tx, input, beforeSql)
  if (!existing) {
    const institutional =
      input.creatorAccountSnapshotId === null
        ? institutionalProfileProvenance(
            {
              kind: 'learner_profile',
              profileId: input.profileId,
              creatorAccountSnapshotId: null,
              provenance: input.provenance,
            },
            input.authCreatedAtUTC6,
          )
        : {}
    await beforeSql()
    await tx.insert(canonicalLearnerProfiles).values({
      profileId: input.profileId,
      creatorAccountSnapshotId: input.creatorAccountSnapshotId,
      ...institutional,
      createdAt: now,
    })
  }
}

/**
 * Virada, lote V3: a ancoragem das criações tranca e confere a linha canônica quando ela existe
 * (mesmas travas e conferências), mas nunca a cria: a linha muda a purga legada da conta.
 */
export async function lockCanonicalLearnerProfileIfPresent(
  tx: Transaction,
  input: { profileId: string; creatorAccountSnapshotId: string },
  beforeSql: () => Promise<void> = async () => {},
) {
  return lockCanonicalLearnerState(tx, input, beforeSql)
}

/** Historical copy cannot create or resurrect a child; current Auth facts are still required. */
export async function lockExistingCanonicalLearnerProfile(
  tx: Transaction,
  input: LearnerProvenance,
  options: { allowDeleted?: boolean } = {},
  beforeSql: () => Promise<void> = async () => {},
) {
  const existing = await lockCanonicalLearnerState(tx, input, beforeSql, options)
  if (!existing) throw new LearnerProfileConflictError()
  return existing
}

/** Legacy deletion cannot interpret historical creator/account IDs as current child ownership. */
export async function assertLegacyPurgeHasNoCanonicalLearners(
  tx: Transaction,
  accountId: string,
  userIds: readonly string[],
) {
  const [row] = await tx
    .select({ profileId: canonicalLearnerProfiles.profileId })
    .from(canonicalLearnerProfiles)
    .where(
      or(
        eq(canonicalLearnerProfiles.creatorAccountSnapshotId, accountId),
        userIds.length ? inArray(canonicalLearnerProfiles.profileId, [...userIds]) : undefined,
      ),
    )
    .limit(1)
  if (row) throw new CanonicalAccountRemovalRequiredError()
}

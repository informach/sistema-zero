import { eq, inArray, or } from 'drizzle-orm'
import {
  CanonicalAccountRemovalRequiredError,
  LearnerProfileConflictError,
} from '../../../domain/learning/learner-profile.errors'
import { lockCanonicalSubject } from './canonical-subject-lock'
import type { Database } from './db'
import { canonicalLearnerProfiles, kidsJourneyEarned } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

async function lockCanonicalLearnerState(
  tx: Transaction,
  input: { profileId: string; creatorAccountSnapshotId: string },
  beforeSql: () => Promise<void> = async () => {},
) {
  await lockCanonicalSubject(tx, { kind: 'learner_profile', ...input }, beforeSql)
  await beforeSql()
  const [existing] = await tx
    .select()
    .from(canonicalLearnerProfiles)
    .where(eq(canonicalLearnerProfiles.profileId, input.profileId))
    .for('update')
  await beforeSql()
  const [earned] = await tx
    .select({ accountId: kidsJourneyEarned.accountId })
    .from(kidsJourneyEarned)
    .where(eq(kidsJourneyEarned.userId, input.profileId))
  if (
    existing?.deletedAt ||
    (existing && existing.creatorAccountSnapshotId !== input.creatorAccountSnapshotId) ||
    (earned && earned.accountId !== input.creatorAccountSnapshotId)
  )
    throw new LearnerProfileConflictError()
  return existing
}

/** Auth has attested a real child. A creator's login fence cannot delete that child's identity. */
export async function lockCanonicalLearnerProfile(
  tx: Transaction,
  input: { profileId: string; creatorAccountSnapshotId: string },
  now: Date,
  beforeSql: () => Promise<void> = async () => {},
) {
  const existing = await lockCanonicalLearnerState(tx, input, beforeSql)
  if (!existing) {
    await beforeSql()
    await tx.insert(canonicalLearnerProfiles).values({
      profileId: input.profileId,
      creatorAccountSnapshotId: input.creatorAccountSnapshotId,
      createdAt: now,
    })
  }
}

/** Historical copy cannot create or resurrect a child; current Auth facts are still required. */
export async function lockExistingCanonicalLearnerProfile(
  tx: Transaction,
  input: { profileId: string; creatorAccountSnapshotId: string },
) {
  const existing = await lockCanonicalLearnerState(tx, input)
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

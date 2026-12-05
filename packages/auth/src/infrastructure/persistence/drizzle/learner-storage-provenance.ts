import { LearnerStorageIdentitySchema } from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import { StudyAuthorityUnavailableError } from '../../../domain/study-access/errors'
import type { Database } from './db'
import { institutionLearnerProfiles, profiles } from './schema'

/** Original creation facts only. The caller must already have authenticated the current actor. */
export async function readLearnerStorageProvenance(
  reader: Pick<Database, 'select'>,
  profileId: string,
  legacyCreator: string | null,
  beforeRead: () => Promise<void>,
) {
  await beforeRead()
  const [row] = await reader
    .select({
      institutionId: institutionLearnerProfiles.institutionId,
      registrationId: institutionLearnerProfiles.registrationId,
      birth: sql<string>`to_char(${profiles.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(profiles)
    .leftJoin(
      institutionLearnerProfiles,
      eq(institutionLearnerProfiles.provisionalProfileId, profiles.id),
    )
    .where(eq(profiles.id, profileId))
    .limit(1)
  if (!row || ((!row.institutionId || !row.registrationId) && !legacyCreator))
    throw new StudyAuthorityUnavailableError()
  const identity = LearnerStorageIdentitySchema.parse(
    row.institutionId && row.registrationId
      ? {
          kind: 'learner_profile',
          profileId,
          creatorAccountSnapshotId: null,
          provenance: {
            kind: 'institution',
            institutionId: row.institutionId,
            registrationId: row.registrationId,
          },
        }
      : { kind: 'learner_profile', profileId, creatorAccountSnapshotId: legacyCreator },
  )
  return { identity, authCreatedAtUTC6: row.birth }
}

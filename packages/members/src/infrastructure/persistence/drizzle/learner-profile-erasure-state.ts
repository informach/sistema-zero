import { eq } from 'drizzle-orm'
import { learnerProfileErasureFences } from './creation-subject-erasure.schema'
import type { Database } from './db'

/** A remoção sem linha canônica é terminal também para o primeiro escritor atrasado. */
export async function hasLearnerProfileErasureFence(
  reader: Pick<Database, 'select'>,
  profileId: string,
  beforeSql: () => Promise<void> = async () => {},
) {
  await beforeSql()
  const [fence] = await reader
    .select({ profileId: learnerProfileErasureFences.profileId })
    .from(learnerProfileErasureFences)
    .where(eq(learnerProfileErasureFences.profileId, profileId))
    .limit(1)
  return fence !== undefined
}

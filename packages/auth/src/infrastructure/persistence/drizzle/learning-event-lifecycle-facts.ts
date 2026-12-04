import type { LearningEventProfileLifecycle } from '@sistemazero/core/learning-identity'
import { eq, inArray, notExists, sql } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { legacyProfileRegistrationPredicate } from './legacy-profile-read'
import { profiles, userDeletionReceipts, users } from './schema'

/** Projeções literais de lifecycle; não autenticam o alvo nem conferem participação remota. */
export async function readLearnerProfileRegistrationFacts(
  reader: Pick<Database, 'select'>,
  ids: readonly string[],
) {
  return ids.length
    ? reader
        .select({
          profileId: profiles.id,
          kind: sql<
            LearningEventProfileLifecycle['registrationKind']
          >`case when ${profiles.custodyKind} is not null then 'custody' when (${legacyProfileRegistrationPredicate(false)}) is true then 'legacy_private' else 'unproven' end`,
        })
        .from(profiles)
        .leftJoin(users, eq(users.id, profiles.accountUserId))
        .where(inArray(profiles.id, [...ids]))
    : []
}
export async function readLearningAccountLifecycleFacts(
  reader: Pick<Database, 'select'>,
  ids: readonly string[],
) {
  return ids.length
    ? reader
        .select({
          accountId: users.id,
          createdAt: sql<string>`to_char(${users.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
          active: sql<boolean>`(${activeAccountPredicate()}) and ${notExists(reader.select({ id: userDeletionReceipts.userId }).from(userDeletionReceipts).where(eq(userDeletionReceipts.userId, users.id)))}`,
        })
        .from(users)
        .where(inArray(users.id, [...ids]))
    : []
}

import { and, eq, isNull, notExists } from 'drizzle-orm'
import type { Database } from './db'
import { legacyProfileRegistrationPredicate } from './legacy-profile-read'
import {
  familyAccounts,
  profileCreationIntents,
  profiles,
  userDeletionReceipts,
  users,
} from './schema'

type Reader = Pick<Database, 'select'>
/** Consultas factuais extraídas literalmente; a autoridade e a janela pertencem ao chamador. */
export async function readLearnerCreationIntent(
  reader: Reader,
  profileId: string,
  beforeSql: () => Promise<void>,
) {
  await beforeSql()
  const [intent] = await reader
    .select({ creator: profileCreationIntents.userId })
    .from(profileCreationIntents)
    .where(eq(profileCreationIntents.profileId, profileId))
    .limit(1)
  return intent
}
export async function readLearnerFamilyOrigin(
  reader: Reader,
  familyId: string | null,
  beforeSql: () => Promise<void>,
) {
  await beforeSql()
  const [family] = familyId
    ? await reader
        .select({
          familyId: familyAccounts.id,
          legacyAccountId: familyAccounts.legacyOwnerUserId,
          state: familyAccounts.state,
        })
        .from(familyAccounts)
        .where(eq(familyAccounts.id, familyId))
        .limit(1)
    : []
  return family
}
export async function readLegacyPrivateRegistration(
  reader: Reader,
  profileId: string,
  creator: string,
  beforeSql: () => Promise<void>,
) {
  await beforeSql()
  const [qualified] = await reader
    .select({ id: profiles.id })
    .from(profiles)
    .innerJoin(users, eq(users.id, profiles.accountUserId))
    .where(
      and(
        eq(profiles.id, profileId),
        eq(profiles.accountUserId, creator),
        isNull(profiles.familyId),
        legacyProfileRegistrationPredicate(false),
        notExists(
          reader
            .select({ id: userDeletionReceipts.userId })
            .from(userDeletionReceipts)
            .where(eq(userDeletionReceipts.userId, users.id)),
        ),
      ),
    )
    .limit(1)
  return qualified
}

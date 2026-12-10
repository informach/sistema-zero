import { and, eq, inArray, isNotNull, ne, or } from 'drizzle-orm'
import { AccountRemovalRequiredError } from '../../../domain/family/family.errors'
import type { Database } from './db'
import { PROFILE_MERGE_HOLDING_STATES } from './profile-merge.repository'
import {
  adultRemovalOperations,
  familyAccounts,
  familyMembers,
  profileAdultOwners,
  profileGuardians,
  profileMergeRuns,
  profiles,
} from './schema'

/**
 * A cascata legada elimina dados por userId/accountId e não distingue sujeito adulto/perfil.
 * Nunca entregar tal escopo ao BFF quando a identidade exige o protocolo de remoção familiar.
 * O chamador mantém a trava profile:<userId>, usada pelos escritores da família e do perfil.
 */
export async function assertLegacyAccountCascadeAllowed(
  db: Pick<Database, 'select'>,
  userId: string,
) {
  // O histórico próprio é outro sujeito; a cascata de login não pode apagá-lo ou terminar em FK.
  const [ownership] = await db
    .select({ id: profileAdultOwners.profileId })
    .from(profileAdultOwners)
    .where(eq(profileAdultOwners.userId, userId))
    .limit(1)
  if (ownership) throw new AccountRemovalRequiredError()
  const [operation] = await db
    .select({ id: adultRemovalOperations.id })
    .from(adultRemovalOperations)
    .where(eq(adultRemovalOperations.targetAccountId, userId))
    .limit(1)
  if (operation) throw new AccountRemovalRequiredError()
  const [family] = await db
    .select({ id: familyAccounts.id })
    .from(familyAccounts)
    .where(eq(familyAccounts.principalUserId, userId))
    .limit(1)
  if (family) throw new AccountRemovalRequiredError()
  const [member] = await db
    .select({ id: familyMembers.familyId })
    .from(familyMembers)
    .where(eq(familyMembers.userId, userId))
    .limit(1)
  if (member) throw new AccountRemovalRequiredError()
  const [guardian] = await db
    .select({ id: profileGuardians.profileId })
    .from(profileGuardians)
    .where(eq(profileGuardians.userId, userId))
    .limit(1)
  if (guardian) throw new AccountRemovalRequiredError()
  const [protectedProfile] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(
      or(
        and(eq(profiles.accountUserId, userId), isNotNull(profiles.custodyKind)),
        and(eq(profiles.id, userId), ne(profiles.accountUserId, userId)),
      ),
    )
    .limit(1)
  if (protectedProfile) throw new AccountRemovalRequiredError()
  // Lote M: um perfil da conta preso numa junção do perfil da escola (viva ou `failed`, como S ou
  // como F) não sai pela cascata: a equipe resolve a junção antes.
  const [merging] = await db
    .select({ id: profileMergeRuns.id })
    .from(profileMergeRuns)
    .innerJoin(
      profiles,
      or(
        eq(profiles.id, profileMergeRuns.sourceProfileId),
        eq(profiles.id, profileMergeRuns.targetProfileId),
      ),
    )
    .where(
      and(
        eq(profiles.accountUserId, userId),
        inArray(profileMergeRuns.state, [...PROFILE_MERGE_HOLDING_STATES]),
      ),
    )
    .limit(1)
  if (merging) throw new AccountRemovalRequiredError()
}

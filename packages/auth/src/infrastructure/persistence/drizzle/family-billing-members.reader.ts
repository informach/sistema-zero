import { FAMILY_RENEWAL_PAGE_LIMIT } from '@sistemazero/core/commerce/family-renewal'
import { FAMILY_ADULT_CAPACITY } from '@sistemazero/core/family-membership'
import { and, asc, eq, gt, inArray, isNull, lte, or } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { adultPublicIdentities, familyAccounts, familyMembers, users } from './schema'

/** Participantes atuais; nenhuma inferência de guarda, pagamento ou titularidade histórica. */
export async function readCurrentFamilyBillingMembers(
  db: Pick<Database, 'select'>,
  familyIds: readonly string[],
  now: Date,
) {
  if (!familyIds.length || familyIds.length > FAMILY_RENEWAL_PAGE_LIMIT)
    throw new Error('Lote de famílias inválido')
  return db
    .select({
      familyId: familyMembers.familyId,
      userId: familyMembers.userId,
      nickname: adultPublicIdentities.nickname,
      endsAt: familyMembers.endsAt,
    })
    .from(familyMembers)
    .innerJoin(users, eq(users.id, familyMembers.userId))
    .innerJoin(familyAccounts, eq(familyAccounts.id, familyMembers.familyId))
    .leftJoin(adultPublicIdentities, eq(adultPublicIdentities.userId, familyMembers.userId))
    .where(
      and(
        inArray(familyMembers.familyId, [...familyIds]),
        eq(familyAccounts.state, 'active'),
        activeAccountPredicate(),
        lte(familyMembers.startsAt, now),
        or(isNull(familyMembers.endsAt), gt(familyMembers.endsAt, now)),
      ),
    )
    .orderBy(asc(familyMembers.familyId), asc(familyMembers.userId))
    .limit(familyIds.length * FAMILY_ADULT_CAPACITY + 1)
}

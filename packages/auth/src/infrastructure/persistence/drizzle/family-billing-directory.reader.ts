import type { FamilyCommerceAuthorityRequest } from '@sistemazero/core/family-identity'
import { FAMILY_ADULT_CAPACITY } from '@sistemazero/core/family-membership'
import { and, asc, eq, gt, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import { FamilyCommerceAuthorityUnavailableError } from '../../../domain/family/family-commerce.errors'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { adultPublicIdentities, familyAccounts, familyMembers, users } from './schema'

/** Two bounded reads in the caller's original RR/window; no emails, fiscal data or guardian inference. */
export async function readFamilyBillingDirectory(
  db: Pick<Database, 'select'>,
  request: Extract<FamilyCommerceAuthorityRequest, { op: 'billing_directory' }>,
  now: Date,
  narrow: (endsAt: Date) => void,
) {
  const rows = await db
    .select({
      familyId: familyAccounts.id,
      createdAt: familyAccounts.createdAt,
      endsAt: familyMembers.endsAt,
    })
    .from(familyMembers)
    .innerJoin(familyAccounts, eq(familyAccounts.id, familyMembers.familyId))
    .innerJoin(users, eq(users.id, familyMembers.userId))
    .where(
      and(
        eq(familyMembers.userId, request.accountId),
        activeAccountPredicate(),
        eq(familyAccounts.state, 'active'),
        lte(familyMembers.startsAt, now),
        or(isNull(familyMembers.endsAt), gt(familyMembers.endsAt, now)),
        sql`'manage_billing'=any(${familyMembers.permissions})`,
        request.cursor ? gt(familyAccounts.id, request.cursor) : undefined,
      ),
    )
    .orderBy(asc(familyAccounts.id))
    .limit(request.limit + 1)
  const selected = rows.slice(0, request.limit)
  for (const row of selected) if (row.endsAt) narrow(row.endsAt)
  if (!selected.length) return { families: [], nextCursor: null }
  const adults = await db
    .select({
      familyId: familyMembers.familyId,
      userId: familyMembers.userId,
      nickname: adultPublicIdentities.nickname,
      endsAt: familyMembers.endsAt,
    })
    .from(familyMembers)
    .innerJoin(users, eq(users.id, familyMembers.userId))
    .leftJoin(adultPublicIdentities, eq(adultPublicIdentities.userId, familyMembers.userId))
    .where(
      and(
        inArray(
          familyMembers.familyId,
          selected.map((row) => row.familyId),
        ),
        activeAccountPredicate(),
        lte(familyMembers.startsAt, now),
        or(isNull(familyMembers.endsAt), gt(familyMembers.endsAt, now)),
      ),
    )
    .orderBy(asc(familyMembers.familyId), asc(familyMembers.userId))
    .limit(selected.length * FAMILY_ADULT_CAPACITY + 1)
  const grouped = new Map<string, typeof adults>()
  for (const adult of adults) {
    if (adult.endsAt) narrow(adult.endsAt)
    const group = grouped.get(adult.familyId) ?? []
    group.push(adult)
    grouped.set(adult.familyId, group)
  }
  const families = selected.map((row) => {
    const members = grouped.get(row.familyId) ?? []
    if (
      !members.length ||
      members.length > FAMILY_ADULT_CAPACITY ||
      members.filter((member) => member.userId === request.accountId).length !== 1
    )
      throw new FamilyCommerceAuthorityUnavailableError()
    return {
      familyId: row.familyId,
      createdAt: row.createdAt.toISOString(),
      adults: members.map((member) => ({
        nickname: member.nickname,
        isViewer: member.userId === request.accountId,
      })),
    }
  })
  return {
    families,
    nextCursor: rows.length > request.limit ? (selected.at(-1)?.familyId ?? null) : null,
  }
}

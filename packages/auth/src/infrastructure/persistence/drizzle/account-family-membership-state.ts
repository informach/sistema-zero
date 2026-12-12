import {
  ACCOUNT_FAMILY_MEMBERSHIP_LIMIT,
  AccountFamilyMembershipSchema,
} from '@sistemazero/core/account-session'
import { FAMILY_ADULT_CAPACITY } from '@sistemazero/core/family-membership'
import { and, asc, eq, gt, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import { activeAccountPredicate } from './account-deletion-state'
import type { AuthReadWindow } from './auth-read-snapshot'
import type { Database } from './db'
import { familyAccounts, familyMembers, users } from './schema'

/** Uma consulta no snapshot original, sem guarda, perfil infantil ou licença implícita. */
export async function readAccountFamilyMembership(
  db: Pick<Database, 'select'>,
  accountId: string,
  window: AuthReadWindow,
) {
  const adult = alias(familyMembers, 'financial_adult'),
    now = window.now
  await window.budget()
  const rows = await db
    .select({
      familyId: familyAccounts.id,
      familyVersion: familyAccounts.version,
      membershipVersion: familyMembers.version,
      startsAt: familyMembers.startsAt,
      endsAt: familyMembers.endsAt,
      adultCount: sql<number>`count(${adult.userId})::int`,
    })
    .from(familyMembers)
    .innerJoin(familyAccounts, eq(familyAccounts.id, familyMembers.familyId))
    .innerJoin(
      adult,
      and(
        eq(adult.familyId, familyAccounts.id),
        lte(adult.startsAt, now),
        or(isNull(adult.endsAt), gt(adult.endsAt, now)),
      ),
    )
    .innerJoin(users, eq(users.id, adult.userId))
    .where(
      and(
        eq(familyMembers.userId, accountId),
        inArray(familyAccounts.state, ['active', 'recovery_pending']),
        lte(familyAccounts.createdAt, now),
        lte(familyMembers.startsAt, now),
        or(isNull(familyMembers.endsAt), gt(familyMembers.endsAt, now)),
        activeAccountPredicate(),
      ),
    )
    .groupBy(
      familyAccounts.id,
      familyAccounts.version,
      familyMembers.version,
      familyMembers.startsAt,
      familyMembers.endsAt,
    )
    .orderBy(asc(familyAccounts.id))
    .limit(ACCOUNT_FAMILY_MEMBERSHIP_LIMIT + 1)
  if (
    rows.length > ACCOUNT_FAMILY_MEMBERSHIP_LIMIT ||
    rows.some((row) => row.adultCount < 1 || row.adultCount > FAMILY_ADULT_CAPACITY)
  )
    throw new FamilyAuthorityUnavailableError()
  for (const row of rows) window.narrow(row.endsAt)
  return AccountFamilyMembershipSchema.parse({
    source: 'auth-family-adult-membership-v1',
    accountId,
    memberships: rows.map((row) => ({
      familyId: row.familyId,
      familyVersion: row.familyVersion,
      membershipVersion: row.membershipVersion,
      startsAt: row.startsAt.toISOString(),
      endsAt: row.endsAt?.toISOString() ?? null,
    })),
  })
}

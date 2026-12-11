import {
  FAMILY_COMMERCE_AUTHORITY_WINDOW_MS,
  type FamilyCommerceAuthorityRequest,
  FamilyCommerceAuthorityResultSchema,
} from '@sistemazero/core/family-identity'
import { FAMILY_ADULT_CAPACITY } from '@sistemazero/core/family-membership'
import { and, asc, eq, gt, isNull, lte, or, sql } from 'drizzle-orm'
import { FamilyCommerceAuthorityUnavailableError } from '../../../domain/family/family-commerce.errors'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { readFamilyBillingDirectory } from './family-billing-directory.reader'
import { readCurrentFamilyBillingMembers } from './family-billing-members.reader'
import { familyAccounts, familyMembers, profiles, users } from './schema'
import { familyStudyStatePredicate } from './study-custody-state'

type Request = Extract<
  FamilyCommerceAuthorityRequest,
  {
    op:
      | 'checkout_scope'
      | 'selection_scope'
      | 'course_credit_scope'
      | 'billing_directory'
      | 'billing_recipients'
  }
>

/** Leitura atômica de identidade/permissão; o prazo começa antes de obter a conexão. */
export async function readFamilyCommerceScope(
  db: Database,
  request: Request,
  now: Date,
  clock: () => Date,
) {
  const start = now.getTime()
  let until = start + FAMILY_COMMERCE_AUTHORITY_WINDOW_MS
  const assertCurrent = () => {
    const current = clock().getTime()
    if (!Number.isFinite(current) || !Number.isFinite(start) || current < start || current >= until)
      throw new FamilyCommerceAuthorityUnavailableError()
  }
  assertCurrent()
  const result = await db.transaction(
    async (tx) => {
      await tx.execute(sql`set local statement_timeout = '2000ms'`)
      if (request.op === 'billing_recipients') {
        const members = await readCurrentFamilyBillingMembers(tx, [request.familyId], now)
        if (members.length > FAMILY_ADULT_CAPACITY)
          throw new FamilyCommerceAuthorityUnavailableError()
        for (const member of members)
          if (member.endsAt) until = Math.min(until, member.endsAt.getTime())
        assertCurrent()
        return FamilyCommerceAuthorityResultSchema.parse({
          op: request.op,
          familyId: request.familyId,
          adultAccountIds: members.map((member) => member.userId),
          checkedAt: now.toISOString(),
          validUntil: new Date(until).toISOString(),
        })
      }
      if (request.op === 'billing_directory') {
        const directory = await readFamilyBillingDirectory(tx, request, now, (end) => {
          until = Math.min(until, end.getTime())
          assertCurrent()
        })
        assertCurrent()
        return FamilyCommerceAuthorityResultSchema.parse({
          op: request.op,
          accountId: request.accountId,
          ...directory,
          checkedAt: now.toISOString(),
          validUntil: new Date(until).toISOString(),
        })
      }
      const permission = request.op === 'selection_scope' ? 'manage_family' : 'manage_billing'
      const memberships = await tx
        .select({
          id: familyAccounts.id,
          version: familyAccounts.version,
          principal: familyAccounts.principalUserId,
          legacy: familyAccounts.legacyOwnerUserId,
          endsAt: familyMembers.endsAt,
        })
        .from(familyMembers)
        .innerJoin(users, eq(users.id, familyMembers.userId))
        .innerJoin(familyAccounts, eq(familyAccounts.id, familyMembers.familyId))
        .where(
          and(
            eq(familyMembers.userId, request.accountId),
            activeAccountPredicate(),
            request.op === 'selection_scope'
              ? familyStudyStatePredicate()
              : eq(familyAccounts.state, 'active'),
            lte(familyMembers.startsAt, now),
            or(isNull(familyMembers.endsAt), gt(familyMembers.endsAt, now)),
            sql`${permission} = any(${familyMembers.permissions})`,
            request.familyId ? eq(familyAccounts.id, request.familyId) : undefined,
          ),
        )
        .orderBy(asc(familyAccounts.id))
        .limit(101)
      if (memberships.length > 100) throw new FamilyCommerceAuthorityUnavailableError()
      const principals = memberships.filter((row) => row.principal === request.accountId)
      const family = request.familyId
        ? memberships[0]
        : principals.length === 1
          ? principals[0]
          : memberships.length === 1
            ? memberships[0]
            : undefined
      if (family?.endsAt) until = Math.min(until, family.endsAt.getTime())
      if (request.op === 'course_credit_scope') {
        // Os adultos confirmados AGORA (conta ativa e pertença vigente); nunca donos históricos.
        const adults = family
          ? await tx
              .select({ id: familyMembers.userId, endsAt: familyMembers.endsAt })
              .from(familyMembers)
              .innerJoin(users, eq(users.id, familyMembers.userId))
              .where(
                and(
                  eq(familyMembers.familyId, family.id),
                  activeAccountPredicate(),
                  lte(familyMembers.startsAt, now),
                  or(isNull(familyMembers.endsAt), gt(familyMembers.endsAt, now)),
                ),
              )
              .orderBy(asc(familyMembers.userId))
              .limit(FAMILY_ADULT_CAPACITY + 1)
          : []
        // Mais adultos do que a capacidade é dado fora da regra: indisponível, nunca um corte.
        if (adults.length > FAMILY_ADULT_CAPACITY)
          throw new FamilyCommerceAuthorityUnavailableError()
        for (const adult of adults)
          if (adult.endsAt) until = Math.min(until, adult.endsAt.getTime())
        assertCurrent()
        return FamilyCommerceAuthorityResultSchema.parse({
          op: request.op,
          accountId: request.accountId,
          familyId: request.familyId,
          checkedAt: now.toISOString(),
          validUntil: new Date(until).toISOString(),
          family: family?.principal
            ? {
                familyVersion: family.version,
                principalAccountId: family.principal,
                adultAccountIds: adults.map((row) => row.id),
              }
            : null,
        })
      }
      const window = { checkedAt: now.toISOString(), validUntil: new Date(until).toISOString() }
      const admitted = family
        ? await tx
            .select({ id: profiles.id })
            .from(profiles)
            .where(
              and(
                eq(profiles.familyId, family.id),
                eq(profiles.status, 'active'),
                eq(profiles.admissionState, 'ready'),
                eq(profiles.custodyKind, 'family_account'),
              ),
            )
            .orderBy(asc(profiles.id))
            .limit(101)
        : []
      if (admitted.length > 100) throw new FamilyCommerceAuthorityUnavailableError()
      if (request.op === 'selection_scope') {
        const ids = new Set(admitted.map((row) => row.id))
        assertCurrent()
        return FamilyCommerceAuthorityResultSchema.parse({
          op: request.op,
          accountId: request.accountId,
          familyId: request.familyId,
          profileIds: request.profileIds,
          allowed: Boolean(family) && request.profileIds.every((id) => ids.has(id)),
          ...window,
        })
      }
      // Gestão e vínculo histórico não atribuem compras pessoais à família.
      const legacyAccountIds = family?.legacy ? [family.legacy] : []
      assertCurrent()
      return FamilyCommerceAuthorityResultSchema.parse({
        op: request.op,
        accountId: request.accountId,
        ...window,
        family: family
          ? {
              familyId: family.id,
              familyVersion: family.version,
              legacyAccountIds,
              profileIds: admitted.map((row) => row.id),
            }
          : null,
      })
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  )
  assertCurrent()
  return result
}

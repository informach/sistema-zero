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
import { readCurrentParentSession } from './parent-session-state'
import { familyAccounts, familyMembers, profiles, users } from './schema'
import { familyStudyStatePredicate } from './study-custody-state'

type Request = Extract<
  FamilyCommerceAuthorityRequest,
  {
    op:
      | 'adult_community_scope'
      | 'checkout_scope'
      | 'selection_scope'
      | 'course_credit_scope'
      | 'billing_view_scope'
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
      const community = request.op === 'adult_community_scope'
      // Mesa da família, lote 6: ver/pausar/cancelar a renovação é de qualquer adulto atual.
      const permission =
        request.op === 'selection_scope' || request.op === 'billing_view_scope'
          ? 'manage_family'
          : 'manage_billing'
      const memberships = await tx
        .select({
          id: familyAccounts.id,
          version: familyAccounts.version,
          principal: familyAccounts.principalUserId,
          legacy: familyAccounts.legacyOwnerUserId,
          endsAt: familyMembers.endsAt,
          permissions: familyMembers.permissions,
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
            community ? undefined : sql`${permission} = any(${familyMembers.permissions})`,
            !community && request.familyId ? eq(familyAccounts.id, request.familyId) : undefined,
          ),
        )
        .orderBy(asc(familyAccounts.id))
        .limit(101)
      if (memberships.length > 100) throw new FamilyCommerceAuthorityUnavailableError()
      if (community) {
        for (const row of memberships) if (row.endsAt) until = Math.min(until, row.endsAt.getTime())
        return FamilyCommerceAuthorityResultSchema.parse({
          op: request.op,
          accountId: request.accountId,
          familyIds: memberships.map((row) => row.id),
          checkedAt: now.toISOString(),
          validUntil: new Date(until).toISOString(),
        })
      }
      const principals = memberships.filter((row) => row.principal === request.accountId)
      const family = request.familyId
        ? memberships[0]
        : principals.length === 1
          ? principals[0]
          : memberships.length === 1
            ? memberships[0]
            : undefined
      if (family?.endsAt) until = Math.min(until, family.endsAt.getTime())
      if (request.op === 'billing_view_scope') {
        // Os adultos ATUAIS (pertença vigente + conta ativa) e o primeiro nome de cada um. Sem
        // família escolhida (ex-membro, família encerrada ou ambígua) é a recusa: `family: null`.
        const adults = family?.principal
          ? await tx
              .select({
                id: familyMembers.userId,
                endsAt: familyMembers.endsAt,
                firstName: users.firstName,
              })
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
        if (adults.length > FAMILY_ADULT_CAPACITY)
          throw new FamilyCommerceAuthorityUnavailableError()
        for (const adult of adults)
          if (adult.endsAt) until = Math.min(until, adult.endsAt.getTime())
        // A sessão regular do pedido, conferida no banco (viva, desta conta, sem perfil, suporte,
        // desktop nem Kids): a hora da última autenticação real decide o login recente.
        let session: { authenticatedAt: number } | null | undefined
        if (request.regularSessionId) {
          const parent = await readCurrentParentSession(
            tx,
            request.accountId,
            request.regularSessionId,
            now,
          )
          if (parent) until = Math.min(until, Date.parse(parent.expiresAt))
          session = parent
            ? {
                authenticatedAt:
                  parent.authenticatedAt > Math.floor(now.getTime() / 1000)
                    ? 0
                    : parent.authenticatedAt,
              }
            : null
        }
        assertCurrent()
        const listed = family?.principal && adults.some((row) => row.id === request.accountId)
        return FamilyCommerceAuthorityResultSchema.parse({
          ...(session === undefined ? {} : { session }),
          op: request.op,
          accountId: request.accountId,
          checkedAt: now.toISOString(),
          validUntil: new Date(until).toISOString(),
          family:
            family?.principal && listed
              ? {
                  familyId: family.id,
                  familyVersion: family.version,
                  principalAccountId: family.principal,
                  adultAccountIds: adults.map((row) => row.id),
                  adultFirstNames: Object.fromEntries(
                    adults.map((row) => [row.id, firstNameOf(row.firstName)]),
                  ),
                  callerCanManageBilling: family.permissions.includes('manage_billing'),
                }
              : null,
        })
      }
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

/** Só o primeiro nome (nunca o sobrenome): "quem pagou" e "quem pausou" na conta da família. */
function firstNameOf(value: string | null): string | null {
  const first = value?.trim().split(/\s+/)[0]?.slice(0, 80)
  return first ? first : null
}

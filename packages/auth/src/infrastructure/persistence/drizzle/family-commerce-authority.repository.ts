import {
  type FamilyCommerceAuthorityRequest,
  FamilyCommerceAuthorityRequestSchema,
  type FamilyCommerceAuthorityResult,
  FamilyCommerceAuthorityResultSchema,
} from '@sistemazero/core/family-identity'
import { and, asc, eq, gt, isNull, lte, or, sql } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { readFamilyCommerceScope } from './family-commerce-scope.reader'
import { familyAccounts, familyMembers, profiles, users } from './schema'

/**
 * Autoridade familiar para o comércio (P1-05), por conta e sem sessão: só o Funnel chama, com a
 * conta que o BFF assinou. Um snapshot read-only por pergunta; nada é concedido por esta leitura.
 */
export class DrizzleFamilyCommerceAuthorityRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async answer(
    input: FamilyCommerceAuthorityRequest,
    now: Date,
  ): Promise<FamilyCommerceAuthorityResult> {
    const request = FamilyCommerceAuthorityRequestSchema.parse(input)
    if (!Number.isFinite(now.getTime())) throw new Error('Relógio familiar inválido.')
    if (
      request.op === 'checkout_scope' ||
      request.op === 'selection_scope' ||
      request.op === 'course_credit_scope'
    )
      return readFamilyCommerceScope(this.db, request, now, this.clock)
    return this.db.transaction(
      async (tx) => {
        const membership = (accountId: string, permission: 'manage_family' | 'manage_billing') =>
          tx
            .select({
              familyId: familyAccounts.id,
              version: familyAccounts.version,
              principal: familyAccounts.principalUserId,
            })
            .from(familyMembers)
            .innerJoin(users, eq(users.id, familyMembers.userId))
            .innerJoin(familyAccounts, eq(familyAccounts.id, familyMembers.familyId))
            .where(
              and(
                eq(familyMembers.userId, accountId),
                activeAccountPredicate(),
                eq(familyAccounts.state, 'active'),
                lte(familyMembers.startsAt, now),
                or(isNull(familyMembers.endsAt), gt(familyMembers.endsAt, now)),
                sql`${permission} = any(${familyMembers.permissions})`,
              ),
            )
            .orderBy(asc(familyAccounts.id))
            .limit(20)
        if (request.op === 'buyer_family') {
          const rows = await membership(request.accountId, 'manage_billing')
          // Família principal primeiro; sem ela, só uma família sem ambiguidade.
          const chosen =
            rows.find((row) => row.principal === request.accountId) ??
            (rows.length === 1 ? rows[0] : undefined)
          return FamilyCommerceAuthorityResultSchema.parse({
            op: 'buyer_family',
            family: chosen ? { familyId: chosen.familyId, familyVersion: chosen.version } : null,
          })
        }
        if (request.op === 'select_profiles') {
          const rows = await membership(request.accountId, 'manage_family')
          return FamilyCommerceAuthorityResultSchema.parse({
            op: 'select_profiles',
            allowed: rows.some((row) => row.familyId === request.familyId),
          })
        }
        const admitted = await tx
          .select({ id: profiles.id })
          .from(profiles)
          .innerJoin(familyAccounts, eq(familyAccounts.id, profiles.familyId))
          .where(
            and(
              eq(profiles.familyId, request.familyId),
              eq(familyAccounts.state, 'active'),
              eq(profiles.status, 'active'),
              eq(profiles.admissionState, 'ready'),
              eq(profiles.custodyKind, 'family_account'),
            ),
          )
          .orderBy(asc(profiles.id))
          .limit(100)
        return FamilyCommerceAuthorityResultSchema.parse({
          op: 'admitted_profiles',
          profileIds: admitted.map((row) => row.id),
        })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}

import {
  type FamilyAuthorityDecision,
  FamilyAuthorityDecisionSchema,
  type FamilyAuthorityRequest,
  FamilyAuthorityRequestSchema,
} from '@sistemazero/core/family-identity'
import { parseKidsSessionClaim } from '@sistemazero/core/security'
import { and, eq, gt, isNull, lte, or, sql } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { familyAccounts, familyMembers, refreshTokenFamilies, users } from './schema'

/**
 * D2: one SQL snapshot with the adult's own current parent session, the active family and the
 * current membership holding the exact permission. No cache; denial carries no family facts.
 */
export class DrizzleFamilyAuthorityRepository {
  constructor(private readonly db: Pick<Database, 'select'>) {}

  async authorize(input: FamilyAuthorityRequest, now: Date): Promise<FamilyAuthorityDecision> {
    const request = FamilyAuthorityRequestSchema.parse(input)
    if (!Number.isFinite(now.getTime())) throw new Error('Relógio de autoridade inválido.')
    let until = now.getTime() + 2_000
    let familyVersion: number | null = null
    const [row] = await this.db
      .select({
        session: refreshTokenFamilies,
        family: { version: familyAccounts.version },
        member: { endsAt: familyMembers.endsAt },
      })
      .from(refreshTokenFamilies)
      .innerJoin(users, eq(users.id, refreshTokenFamilies.userId))
      .innerJoin(
        familyMembers,
        and(
          eq(familyMembers.familyId, request.familyId),
          eq(familyMembers.userId, users.id),
          lte(familyMembers.startsAt, now),
          or(isNull(familyMembers.endsAt), gt(familyMembers.endsAt, now)),
          sql`${request.permission} = any(${familyMembers.permissions})`,
        ),
      )
      .innerJoin(
        familyAccounts,
        and(eq(familyAccounts.id, familyMembers.familyId), eq(familyAccounts.state, 'active')),
      )
      .where(
        and(
          eq(refreshTokenFamilies.id, request.actor.sessionId),
          eq(refreshTokenFamilies.userId, request.actor.userId),
          activeAccountPredicate(),
          isNull(refreshTokenFamilies.revokedAt),
          isNull(refreshTokenFamilies.impersonatorUserId),
          isNull(refreshTokenFamilies.desktopContext),
          gt(refreshTokenFamilies.expiresAt, now),
        ),
      )
      .limit(1)
    if (row) {
      const claim = parseKidsSessionClaim(row.session.kidsContext)
      if (
        claim?.kind === 'parent' &&
        claim.sessionId === request.actor.sessionId &&
        claim.authenticatedAt <= Math.floor(now.getTime() / 1_000)
      ) {
        familyVersion = row.family.version
        until = Math.min(until, row.session.expiresAt.getTime())
        if (row.member.endsAt) until = Math.min(until, row.member.endsAt.getTime())
      }
    }
    if (until <= now.getTime()) familyVersion = null
    return FamilyAuthorityDecisionSchema.parse({
      ...request,
      allowed: familyVersion !== null,
      familyVersion,
      checkedAt: now.toISOString(),
      validUntil: new Date(Math.max(until, now.getTime() + 1)).toISOString(),
    })
  }
}

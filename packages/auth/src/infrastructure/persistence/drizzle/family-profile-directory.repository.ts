import type { VerifiedActor } from '@sistemazero/core/family-identity'
import {
  type FamilyProfileCreationDirectoryQuery,
  FamilyProfileCreationDirectoryQuerySchema,
  FamilyProfileCreationDirectorySchema,
} from '@sistemazero/core/profile-admission/families'
import { and, asc, eq, gt, isNull, lte, or, sql } from 'drizzle-orm'
import type { FamilyProfileDirectory } from '../../../domain/ports/family-profile-directory.port'
import type { Database } from './db'
import { readForCurrentParent } from './parent-session-state'
import { familyAccounts, familyMembers, users } from './schema'

/** Only current manage_family memberships, filtered before pagination; no financial-role inference. */
export class DrizzleFamilyProfileDirectory implements FamilyProfileDirectory {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  list(actor: VerifiedActor, queryInput: FamilyProfileCreationDirectoryQuery) {
    const query = FamilyProfileCreationDirectoryQuerySchema.parse(queryInput),
      at = this.clock()
    return readForCurrentParent(this.db, this.clock, actor, at, async (tx, userId) => {
      const rows = await tx
        .select({
          familyId: familyAccounts.id,
          version: familyAccounts.version,
          createdAt: familyAccounts.createdAt,
          firstName: users.firstName,
          lastName: users.lastName,
          membershipUntil: familyMembers.endsAt,
        })
        .from(familyMembers)
        .innerJoin(familyAccounts, eq(familyAccounts.id, familyMembers.familyId))
        .innerJoin(users, eq(users.id, familyAccounts.principalUserId))
        .where(
          and(
            eq(familyMembers.userId, userId),
            eq(familyAccounts.state, 'active'),
            sql`'manage_family' = any(${familyMembers.permissions})`,
            lte(familyMembers.startsAt, at),
            or(isNull(familyMembers.endsAt), gt(familyMembers.endsAt, at)),
            query.cursor ? gt(familyAccounts.id, query.cursor) : undefined,
          ),
        )
        .orderBy(asc(familyAccounts.id))
        .limit(query.limit + 1)
      const visible = rows.slice(0, query.limit)
      return {
        validUntil: Math.min(
          Infinity,
          ...visible.map((row) => row.membershipUntil?.getTime() ?? Infinity),
        ),
        value: FamilyProfileCreationDirectorySchema.parse({
          families: visible.map((row) => {
            const name = [row.firstName, row.lastName].filter(Boolean).join(' ').trim()
            return {
              familyId: row.familyId,
              version: row.version,
              createdAt: row.createdAt.toISOString(),
              label: name ? `Família de ${name}` : 'Família sob sua gestão',
            }
          }),
          page: {
            limit: query.limit,
            nextCursor: rows.length > query.limit ? (visible.at(-1)?.familyId ?? null) : null,
          },
        }),
      }
    })
  }
}

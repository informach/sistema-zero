import { TEAM_ROLES } from '@sistemazero/core/identity'
import type { StaffConversationRequest } from '@sistemazero/core/staff'
import { and, eq, gt, inArray, isNotNull, isNull, notExists } from 'drizzle-orm'
import { StaffAuthorityUnavailableError } from '../../../domain/staff/staff-authority.errors'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { refreshTokenFamilies, userDeletionReceipts, users } from './schema'

/** Shared actual own regular staff-session predicates. Caller owns transaction/window and resource purpose. */
export async function readCurrentStaffSession(
  db: Pick<Database, 'select'>,
  request: StaffConversationRequest,
  at: Date,
) {
  const [row] = await db
    .select({
      role: users.role,
      version: users.version,
      expiresAt: refreshTokenFamilies.expiresAt,
    })
    .from(refreshTokenFamilies)
    .innerJoin(users, eq(users.id, refreshTokenFamilies.userId))
    .where(
      and(
        eq(refreshTokenFamilies.id, request.actor.sessionId),
        eq(refreshTokenFamilies.userId, request.actor.userId),
        activeAccountPredicate(),
        notExists(
          db
            .select({ id: userDeletionReceipts.userId })
            .from(userDeletionReceipts)
            .where(eq(userDeletionReceipts.userId, users.id)),
        ),
        inArray(users.role, [...TEAM_ROLES]),
        isNotNull(users.passwordSetAt),
        isNull(refreshTokenFamilies.revokedAt),
        isNull(refreshTokenFamilies.kidsContext),
        isNull(refreshTokenFamilies.desktopContext),
        isNull(refreshTokenFamilies.impersonatorUserId),
        gt(refreshTokenFamilies.expiresAt, at),
      ),
    )
    .limit(1)
  return row ?? null
}

export function throwStaffAuthoritySqlError(cause: unknown): never {
  const seen = new Set<unknown>()
  let current: unknown = cause
  while (current && typeof current === 'object' && !seen.has(current)) {
    seen.add(current)
    if ('code' in current && ['55P03', '57014'].includes(String(current.code)))
      throw new StaffAuthorityUnavailableError()
    current = 'cause' in current ? current.cause : null
  }
  throw cause
}

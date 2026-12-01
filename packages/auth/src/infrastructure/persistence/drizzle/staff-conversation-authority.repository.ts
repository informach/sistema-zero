import { TEAM_ROLES } from '@sistemazero/core/identity'
import {
  type StaffConversationAuthorization,
  StaffConversationAuthorizationSchema,
  type StaffConversationRequest,
  StaffConversationRequestSchema,
} from '@sistemazero/core/staff'
import { and, eq, gt, inArray, isNotNull, isNull, notExists, sql } from 'drizzle-orm'
import type { StaffConversationAuthorityRepository } from '../../../domain/ports/staff-conversation-authority.port'
import { StaffAuthorityUnavailableError } from '../../../domain/staff/staff-authority.errors'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { refreshTokenFamilies, userDeletionReceipts, users } from './schema'

/** Reads actual global role and own regular browser session, never a learner or delegated staff claim. */
export class DrizzleStaffConversationAuthorityRepository
  implements StaffConversationAuthorityRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async read(input: StaffConversationRequest): Promise<StaffConversationAuthorization> {
    const request = StaffConversationRequestSchema.parse(input),
      started = this.clock().getTime()
    if (!Number.isFinite(started)) throw new StaffAuthorityUnavailableError()
    let deadline = started + 2000
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (!Number.isFinite(at) || at < started || at >= deadline)
        throw new StaffAuthorityUnavailableError()
      return at
    }
    try {
      return await this.db.transaction(
        async (tx) => {
          const remaining = deadline - assertCurrent()
          await tx.execute(sql`select set_config('statement_timeout', ${`${remaining}ms`}, true)`)
          const [row] = await tx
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
                  tx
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
                gt(refreshTokenFamilies.expiresAt, new Date(started)),
              ),
            )
            .limit(1)
          let result: StaffConversationAuthorization
          if (row) {
            deadline = Math.min(deadline, row.expiresAt.getTime())
            result = StaffConversationAuthorizationSchema.parse({
              state: 'resolved',
              request,
              role: row.role,
              userVersion: row.version,
              checkedAt: new Date(started).toISOString(),
              validUntil: new Date(deadline).toISOString(),
            })
          } else result = StaffConversationAuthorizationSchema.parse({ state: 'denied', request })
          assertCurrent()
          return result
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
    } catch (cause) {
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
  }
}

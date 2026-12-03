import {
  type StaffConversationAuthorization,
  StaffConversationAuthorizationSchema,
  type StaffConversationRequest,
  StaffConversationRequestSchema,
} from '@sistemazero/core/staff'
import { sql } from 'drizzle-orm'
import type { StaffConversationAuthorityRepository } from '../../../domain/ports/staff-conversation-authority.port'
import { StaffAuthorityUnavailableError } from '../../../domain/staff/staff-authority.errors'
import type { Database } from './db'
import { readCurrentStaffSession, throwStaffAuthoritySqlError } from './staff-session-state'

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
          const row = await readCurrentStaffSession(tx, request, new Date(started))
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
      throwStaffAuthoritySqlError(cause)
    }
  }
}

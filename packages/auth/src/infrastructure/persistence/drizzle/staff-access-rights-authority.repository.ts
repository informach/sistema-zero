import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import {
  type StaffAccessRightsAuthorization,
  StaffAccessRightsAuthorizationSchema,
  type StaffAccessRightsRequest,
  StaffAccessRightsRequestSchema,
} from '@sistemazero/core/staff'
import { sql } from 'drizzle-orm'
import type { StaffAccessRightsAuthorityRepository } from '../../../domain/ports/staff-access-rights-authority.port'
import { StaffAuthorityUnavailableError } from '../../../domain/staff/staff-authority.errors'
import type { Database } from './db'
import { readCurrentStaffSession, throwStaffAuthoritySqlError } from './staff-session-state'

export class DrizzleStaffAccessRightsAuthorityRepository
  implements StaffAccessRightsAuthorityRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(input: StaffAccessRightsRequest): Promise<StaffAccessRightsAuthorization> {
    const request = StaffAccessRightsRequestSchema.parse(input),
      start = this.clock().getTime()
    if (!Number.isFinite(start)) throw new StaffAuthorityUnavailableError()
    let deadline = start + 2000
    const guard = () => {
      const now = this.clock().getTime()
      if (!Number.isFinite(now) || now < start || now >= deadline)
        throw new StaffAuthorityUnavailableError()
      return now
    }
    try {
      return await this.db.transaction(
        async (tx) => {
          await tx.execute(
            sql`select set_config('statement_timeout', ${`${deadline - guard()}ms`}, true)`,
          )
          const row = await readCurrentStaffSession(tx, request, new Date(start)),
            allowed =
              row &&
              (request.action === 'read' ||
                (TEAM_ADMIN_ROLES as readonly string[]).includes(row.role))
          let result: StaffAccessRightsAuthorization
          if (row && allowed) {
            deadline = Math.min(deadline, row.expiresAt.getTime())
            result = StaffAccessRightsAuthorizationSchema.parse({
              state: 'resolved',
              request,
              role: row.role,
              userVersion: row.version,
              checkedAt: new Date(start).toISOString(),
              validUntil: new Date(deadline).toISOString(),
            })
          } else result = StaffAccessRightsAuthorizationSchema.parse({ state: 'denied', request })
          guard()
          return result
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
    } catch (cause) {
      throwStaffAuthoritySqlError(cause)
    }
  }
}

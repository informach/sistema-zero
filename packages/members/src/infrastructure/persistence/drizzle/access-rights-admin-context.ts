import type {
  ResolvedStaffAccessRightsAuthorization,
  StaffAccessRightsRequest,
} from '@sistemazero/core/staff'
import { sql } from 'drizzle-orm'
import {
  captureAccessRightsAdminWindow,
  StaffAccessRightsUnavailableError,
} from '../../../domain/access-rights/admin-authorization'
import type { AccessSourceTransaction } from './access-source-ledger'
import type { Database } from './db'
import { transientSqlFailure } from './transient-sql-failure'

/** Session attestation is ephemeral; it never enters the historical command hash. */
export async function withAccessRightsAdminContext<T>(
  db: Database,
  authorization: ResolvedStaffAccessRightsAuthorization,
  actorUserId: string,
  action: StaffAccessRightsRequest['action'],
  clock: () => Date,
  work: (tx: AccessSourceTransaction) => Promise<T>,
): Promise<T> {
  const window = captureAccessRightsAdminWindow(
    authorization,
    {
      purpose: 'access_rights_admin',
      actor: { userId: actorUserId, sessionId: authorization.request.actor.sessionId },
      action,
    },
    clock,
  )
  try {
    return await db.transaction(async (tx) => {
      const remaining = window.deadline - window.assertCurrent()
      await tx.execute(sql`select set_config('statement_timeout', ${`${remaining}ms`}, true)`)
      window.assertCurrent()
      const result = await work(tx)
      window.assertCurrent()
      return result
    })
  } catch (cause) {
    if (transientSqlFailure(cause)) throw new StaffAccessRightsUnavailableError()
    throw cause
  }
}

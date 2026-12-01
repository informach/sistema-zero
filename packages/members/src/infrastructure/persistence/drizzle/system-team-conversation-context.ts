import { ForbiddenError } from '@sistemazero/core/http'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { eq, sql } from 'drizzle-orm'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../../domain/conversations/staff-conversation-authorization'
import type { ConversationHistoryTransaction } from './conversation-history-context'
import type { Database } from './db'
import { accountDeletionFences } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

/** Auth proof contains a global TEAM_ROLE from an own regular session. Not an institutional authority. */
export async function withSystemTeamConversationRead<T>(
  db: Database,
  input: ResolvedStaffConversationAuthorization,
  clock: () => Date,
  work: (tx: ConversationHistoryTransaction, staffId: string) => Promise<T>,
) {
  const current = captureStaffConversationWindow(input, 'read', clock),
    staffId = current.authorization.request.actor.userId
  try {
    return await db.transaction(
      async (tx) => {
        const remaining = Math.max(1, current.deadline - current.assertCurrent())
        await tx.execute(sql`select set_config('statement_timeout',${`${remaining}ms`},true)`)
        await tx.execute(sql`set local time zone 'UTC'`)
        const [fence] = await tx
          .select({ id: accountDeletionFences.accountId })
          .from(accountDeletionFences)
          .where(eq(accountDeletionFences.accountId, staffId))
        if (fence) throw new ForbiddenError('Esta conta foi excluída.')
        current.assertCurrent()
        const result = await work(tx, staffId)
        current.assertCurrent()
        return result
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  } catch (cause) {
    if (transientSqlFailure(cause)) throw new StaffConversationAuthorityUnavailableError()
    throw cause
  }
}

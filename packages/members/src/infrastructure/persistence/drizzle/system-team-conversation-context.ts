import type {
  ResolvedStaffConversationAuthorization,
  StaffConversationRequest,
} from '@sistemazero/core/staff'
import { sql } from 'drizzle-orm'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../../domain/conversations/staff-conversation-authorization'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import type { ConversationHistoryTransaction } from './conversation-history-context'
import { assertCanonicalConversationSource } from './conversation-source-control'
import type { Database } from './db'
import { withPrivateLearningStorage } from './private-learning-storage'
import { transientSqlFailure } from './transient-sql-failure'

/** Auth proof contains a global TEAM_ROLE from an own regular session. Not an institutional authority. */
export async function withSystemTeamConversationRead<T>(
  db: Database,
  input: ResolvedStaffConversationAuthorization,
  clock: () => Date,
  work: (tx: ConversationHistoryTransaction, staffId: string) => Promise<T>,
) {
  return withSystemTeamConversationPurpose(db, input, 'read', clock, work)
}

/** Uses the same original purpose while selecting the actual storage target. */
export async function withSystemTeamConversationPurpose<T>(
  db: Database,
  input: ResolvedStaffConversationAuthorization,
  action: StaffConversationRequest['action'],
  clock: () => Date,
  work: (tx: ConversationHistoryTransaction, staffId: string) => Promise<T>,
) {
  const current = captureStaffConversationWindow(input, action, clock),
    staffId = current.authorization.request.actor.userId
  try {
    return await db.transaction(
      async (tx) => {
        const remaining = Math.max(1, current.deadline - current.assertCurrent())
        await tx.execute(sql`select set_config('statement_timeout',${`${remaining}ms`},true)`)
        await tx.execute(sql`set local time zone 'UTC'`)
        await assertAdultNamespaceOpen(tx, staffId)
        await assertCanonicalConversationSource(tx)
        current.assertCurrent()
        const result = await work(tx, staffId)
        current.assertCurrent()
        return result
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  } catch (cause) {
    if (transientSqlFailure(cause)) throw new StaffConversationAuthorityUnavailableError()
    return withPrivateLearningStorage(() => Promise.reject(cause))
  }
}

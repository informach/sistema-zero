import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { eq, sql } from 'drizzle-orm'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../../domain/conversations/staff-conversation-authorization'
import type { Database } from './db'
import { accountDeletionFences } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

export type ConversationHistoryTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Current administrative migration purpose only. Never supplies classification or learner identity. */
export async function withConversationHistoryAuthority<T>(
  db: Database,
  input: ResolvedStaffConversationAuthorization,
  clock: () => Date,
  write: boolean,
  work: (
    tx: ConversationHistoryTransaction,
    authority: Readonly<ResolvedStaffConversationAuthorization>,
    at: Date,
  ) => Promise<T>,
  additionalAccountIds: readonly string[] = [],
): Promise<T> {
  const current = captureStaffConversationWindow(input, 'manage', clock),
    actor = current.authorization.request.actor.userId,
    at = new Date(current.assertCurrent())
  if (!(TEAM_ADMIN_ROLES as readonly string[]).includes(current.authorization.role))
    throw new ForbiddenError('Esta conferência exige uma conta administrativa ativa.')
  try {
    return await db.transaction(
      async (tx) => {
        const remaining = Math.max(1, current.deadline - current.assertCurrent())
        await tx.execute(sql`select set_config('statement_timeout', ${`${remaining}ms`}, true)`)
        await tx.execute(sql`set local time zone 'UTC'`)
        if (write)
          for (const id of [
            ...new Set([
              actor,
              ...additionalAccountIds.map((value) => IdentityUuidSchema.parse(value)),
            ]),
          ].sort())
            await tx.execute(
              sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${id}`},0))`,
            )
        const [fence] = await tx
          .select({ id: accountDeletionFences.accountId })
          .from(accountDeletionFences)
          .where(eq(accountDeletionFences.accountId, actor))
        if (fence) throw new ForbiddenError('Esta conta foi excluída.')
        current.assertCurrent()
        const result = await work(tx, current.authorization, at)
        current.assertCurrent()
        return result
      },
      write ? undefined : { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  } catch (cause) {
    if (transientSqlFailure(cause)) throw new StaffConversationAuthorityUnavailableError()
    throw cause
  }
}

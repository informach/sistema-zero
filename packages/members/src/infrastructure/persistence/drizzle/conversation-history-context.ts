import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import { sql } from 'drizzle-orm'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../../domain/conversations/staff-conversation-authorization'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import type { Database } from './db'
import { withPrivateLearningStorage } from './private-learning-storage'
import { sqlFailureMatches, transientSqlFailure } from './transient-sql-failure'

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
  /**
   * Virada, lote V3 (opt-in): espera curta por TODA trava da transação, inclusive as das contas
   * logo abaixo, e a trava que não vem a tempo (ou o impasse) vira `busy()`. Sem isso, nada muda.
   */
  lock?: { timeoutMs: number; busy: () => Error },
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
        if (lock)
          await tx.execute(
            sql`select set_config('lock_timeout', ${`${Math.max(1, Math.min(lock.timeoutMs, remaining))}ms`}, true)`,
          )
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
        await assertAdultNamespaceOpen(tx, actor)
        current.assertCurrent()
        const result = await work(tx, current.authorization, at)
        current.assertCurrent()
        return result
      },
      write ? undefined : { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  } catch (cause) {
    if (lock && sqlFailureMatches(cause, ['55P03', '40P01'])) throw lock.busy()
    if (transientSqlFailure(cause)) throw new StaffConversationAuthorityUnavailableError()
    return withPrivateLearningStorage(() => Promise.reject(cause))
  }
}

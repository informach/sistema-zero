import type { DetachAdultAuthRequest } from '@sistemazero/core/account-removal/auth-detachment'
import { eq, sql } from 'drizzle-orm'
import { AdultAuthDetachmentUnavailableError } from '../../../domain/user/adult-auth-detachment.errors'
import { AdultRemovalCaseUnavailableError } from '../../../domain/user/adult-removal-case.errors'
import type { Database } from './db'
import { users } from './schema'
import { isSqlWindowFailure } from './sql-window-failure'

export type AdultAuthDetachmentTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export type AdultAuthDetachmentWindow = {
  started: number
  assertCurrent: () => number
  limitStatement: () => Promise<void>
}
/** Ordering/window only. The repository must validate the actual persisted purpose before effects. */
export async function withAdultAuthDetachmentTransaction<T>(
  db: Database,
  command: DetachAdultAuthRequest,
  clock: () => Date,
  work: (tx: AdultAuthDetachmentTransaction, window: AdultAuthDetachmentWindow) => Promise<T>,
) {
  const started = clock().getTime(),
    deadline = started + 2000,
    assertCurrent = () => {
      const at = clock().getTime()
      if (!Number.isFinite(started) || !Number.isFinite(at) || at < started || at >= deadline)
        throw new AdultAuthDetachmentUnavailableError()
      return at
    }
  assertCurrent()
  try {
    return await db.transaction(
      async (tx) => {
        const limitStatement = async () => {
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
        }
        await limitStatement()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${command.target.accountId}`},0))`,
        )
        await limitStatement()
        await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.id, command.target.accountId))
          .for('update')
        await limitStatement()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`adult-removal-operation:${command.operationId}`},0))`,
        )
        const result = await work(tx, { started, assertCurrent, limitStatement })
        assertCurrent()
        return result
      },
      { isolationLevel: 'read committed' },
    )
  } catch (cause) {
    if (isSqlWindowFailure(cause) || cause instanceof AdultRemovalCaseUnavailableError)
      throw new AdultAuthDetachmentUnavailableError()
    throw cause
  }
}

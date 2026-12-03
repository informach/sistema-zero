import {
  type AdultRemovalCaseAcceptance,
  AdultRemovalCaseAcceptanceSchema,
} from '@sistemazero/core/account-removal/case'
import { ForbiddenError } from '@sistemazero/core/http'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import { AdultRemovalCaseUnavailableError } from '../../../domain/user/adult-removal-case.errors'
import type { Database } from './db'
import { refreshTokenFamilies, users } from './schema'
import { isSqlWindowFailure } from './sql-window-failure'
import { readCurrentStaffSession } from './staff-session-state'

export type AdultRemovalCaseTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Actor = { readonly userId: string; readonly sessionId: string }
export function adultRemovalUtc6(at: number) {
  return `${new Date(at).toISOString().slice(0, -1)}000Z`
}
export async function withAdultRemovalCaseAdministrator<T>(
  db: Database,
  actor: Actor,
  clock: () => Date,
  write: boolean,
  relatedAccountIds: string[],
  work: (
    tx: AdultRemovalCaseTransaction,
    context: {
      assertCurrent: () => number
      restrictUntil: (validUntil: number) => Promise<void>
      acceptance: (purpose: AdultRemovalCaseAcceptance['purpose']) => AdultRemovalCaseAcceptance
    },
  ) => Promise<T>,
) {
  const started = clock().getTime()
  let deadline = started + 2000
  const assertCurrent = () => {
    const at = clock().getTime()
    if (
      !Number.isFinite(started) ||
      !Number.isFinite(at) ||
      !Number.isFinite(deadline) ||
      at < started ||
      at >= deadline
    )
      throw new AdultRemovalCaseUnavailableError()
    return at
  }
  assertCurrent()
  try {
    return await db.transaction(
      async (tx) => {
        await tx.execute(
          sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
        )
        if (write) {
          const ids = [...new Set([actor.userId, ...relatedAccountIds])].sort()
          for (const id of ids) {
            assertCurrent()
            await tx.execute(
              sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${id}`},0))`,
            )
          }
          await tx
            .select({ id: users.id })
            .from(users)
            .where(inArray(users.id, ids))
            .orderBy(asc(users.id))
            .for('update')
          await tx
            .select({ id: refreshTokenFamilies.id })
            .from(refreshTokenFamilies)
            .where(
              and(
                eq(refreshTokenFamilies.id, actor.sessionId),
                eq(refreshTokenFamilies.userId, actor.userId),
              ),
            )
            .for('update')
        }
        const current = await readCurrentStaffSession(tx, { actor }, new Date(started))
        if (current?.role !== 'superadmin')
          throw new ForbiddenError('Este caso exige sessão própria atual de superadmin.')
        deadline = Math.min(deadline, current.expiresAt.getTime())
        assertCurrent()
        await tx.execute(
          sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
        )
        const restrictUntil = async (validUntil: number) => {
          deadline = Math.min(deadline, validUntil)
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
        }
        const acceptance = (purpose: AdultRemovalCaseAcceptance['purpose']) =>
            AdultRemovalCaseAcceptanceSchema.parse({
              purpose,
              actorId: actor.userId,
              sessionSnapshotId: actor.sessionId,
              role: 'superadmin',
              userVersion: current.version,
              checkedAt: new Date(started).toISOString(),
              validUntil: new Date(deadline).toISOString(),
            }),
          result = await work(tx, { assertCurrent, restrictUntil, acceptance })
        assertCurrent()
        return result
      },
      // Waiting for account/nonce locks must observe a preceding committed capture.
      // The complete scope itself is one SQL statement; authority rows stay locked.
      write
        ? { isolationLevel: 'read committed' }
        : { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  } catch (cause) {
    if (isSqlWindowFailure(cause)) throw new AdultRemovalCaseUnavailableError()
    throw cause
  }
}

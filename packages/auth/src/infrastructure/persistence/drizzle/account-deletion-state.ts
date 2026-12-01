import { and, asc, eq, inArray, notExists, sql } from 'drizzle-orm'
import { AccountDeletionInProgressError } from '../../../domain/user/user.errors'
import type { Database } from './db'
import {
  accountDeletionPreparations,
  adultRemovalOperations,
  userDeletionReceipts,
  users,
} from './schema'

/** Uma conta em remoção não volta a ser utilizável por simples mudança de status. */
export function activeAccountPredicate() {
  return and(
    eq(users.status, 'active'),
    sql`not exists (select 1 from ${accountDeletionPreparations} where ${accountDeletionPreparations.userId} = ${users.id})`,
    sql`not exists (select 1 from ${adultRemovalOperations} where ${adultRemovalOperations.targetAccountId} = ${users.id})`,
  )
}

/** Serialize credential/challenge issuance with removal; never trust an earlier UserAggregate. */
export async function lockActiveAccounts(
  tx: Parameters<Parameters<Database['transaction']>[0]>[0],
  userIds: readonly string[],
) {
  const ids = [...new Set(userIds)].sort()
  if (ids.length === 0) return false
  for (const id of ids)
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${id}`},0))`)
  const rows = await tx
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        inArray(users.id, ids),
        activeAccountPredicate(),
        notExists(
          tx
            .select({ id: userDeletionReceipts.userId })
            .from(userDeletionReceipts)
            .where(eq(userDeletionReceipts.userId, users.id)),
        ),
      ),
    )
    .orderBy(asc(users.id))
    .for('share')
  return rows.length === ids.length
}

export async function assertAccountNotDeleting(db: Pick<Database, 'select'>, userId: string) {
  const [operation] = await db
    .select({ id: adultRemovalOperations.id })
    .from(adultRemovalOperations)
    .where(eq(adultRemovalOperations.targetAccountId, userId))
    .limit(1)
  if (operation) throw new AccountDeletionInProgressError()
  const [intent] = await db
    .select({ id: accountDeletionPreparations.userId })
    .from(accountDeletionPreparations)
    .where(eq(accountDeletionPreparations.userId, userId))
    .limit(1)
  if (intent) throw new AccountDeletionInProgressError()
  // Recibos anteriores à intenção durável também são terminais para o mesmo UUID.
  const [receipt] = await db
    .select({ id: userDeletionReceipts.userId })
    .from(userDeletionReceipts)
    .where(eq(userDeletionReceipts.userId, userId))
    .limit(1)
  if (receipt) throw new AccountDeletionInProgressError()
}

import { and, eq, sql } from 'drizzle-orm'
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

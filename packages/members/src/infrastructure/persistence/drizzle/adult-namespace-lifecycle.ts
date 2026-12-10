import { ForbiddenError } from '@sistemazero/core/http'
import { type SQL, sql } from 'drizzle-orm'
import { activityDemoPrivateOperations } from './activity-demo-private.schema'
import type { Database } from './db'
import { accountDeletionFences, adultRemovalPeerReceipts } from './schema'

/** Only adult_account. A historical creator or equal learner UUID never selects this branch. */
export function adultNamespaceClosed(accountId: string | SQL): SQL {
  return sql`(exists(select 1 from ${accountDeletionFences}
    where ${accountDeletionFences.accountId}=${accountId})
    or exists(select 1 from ${adultRemovalPeerReceipts}
    where ${adultRemovalPeerReceipts.targetAccountId}=${accountId})
    or exists(select 1 from ${activityDemoPrivateOperations}
    where ${activityDemoPrivateOperations.accountId}=${accountId}
      and ${activityDemoPrivateOperations.kind}='adult_removal'))`
}

/** Caller holds the native account locks or the collective source-table barrier for writes. */
export async function isAdultNamespaceClosed(db: Pick<Database, 'execute'>, accountId: string) {
  const [state] = await db.execute<{ closed: boolean }>(
    sql`select ${adultNamespaceClosed(accountId)} as closed`,
  )
  if (!state || typeof state.closed !== 'boolean')
    throw new Error('Estado do namespace adulto indisponível.')
  return state.closed
}

export async function assertAdultNamespaceOpen(db: Pick<Database, 'execute'>, accountId: string) {
  if (await isAdultNamespaceClosed(db, accountId))
    throw new ForbiddenError('Este acesso adulto foi encerrado.')
}

/**
 * Cerca de um escritor adulto que não passa pela trava do dono (Reviews046, 002, 07/12/2026): a
 * trava da conta, a primeira da purga adulta, e o namespace aberto. O escritor que esperou a purga
 * e chega depois do recibo é recusado. Use só para o sujeito adulto; a criança de UUID igual é
 * outro sujeito.
 */
export async function fenceAdultAccountWrite(
  tx: Pick<Database, 'execute'>,
  accountId: string,
): Promise<void> {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${accountId}`},0))`,
  )
  await assertAdultNamespaceOpen(tx, accountId)
}

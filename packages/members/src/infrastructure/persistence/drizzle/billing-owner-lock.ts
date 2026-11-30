import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { eq, sql } from 'drizzle-orm'
import type { MembersDatabaseExecutor } from './db'
import { accountDeletionFences } from './schema'

/** The buyer account is explicit in the paid grant; this never derives it from a profile ID. */
export async function lockBillingAccount(db: MembersDatabaseExecutor, rawAccountId: string) {
  const state = await lockBillingAccountState(db, rawAccountId)
  if (state.deletionFencedAt) throw new ForbiddenError('Esta conta foi excluída.')
  return state.accountId
}

/** Financial receivers must retain a terminal receipt without granting after deletion. */
export async function lockBillingAccountState(db: MembersDatabaseExecutor, rawAccountId: string) {
  const accountId = IdentityUuidSchema.parse(rawAccountId)
  await db.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${accountId}`},0))`,
  )
  const [fence] = await db
    .select()
    .from(accountDeletionFences)
    .where(eq(accountDeletionFences.accountId, accountId))
    .limit(1)
  return { accountId, deletionFencedAt: fence ? new Date(fence.createdAt.getTime()) : null }
}

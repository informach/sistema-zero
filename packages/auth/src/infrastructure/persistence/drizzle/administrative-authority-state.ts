import { ForbiddenError } from '@sistemazero/core/http'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { users } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export async function requireCurrentAdmin(db: Pick<Database, 'select'>, actor: string) {
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        eq(users.id, actor),
        activeAccountPredicate(),
        inArray(users.role, ['admin', 'superadmin']),
      ),
    )
    .limit(1)
  if (!row) throw new ForbiddenError('Esta ação exige uma conta administrativa ativa.')
}
/** Same account fence used by changes of status and removal. Never hold it over HTTP. */
export async function lockCurrentAdmin(tx: Transaction, actor: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${actor}`}, 0))`)
  await tx.select({ id: users.id }).from(users).where(eq(users.id, actor)).limit(1).for('update')
  await requireCurrentAdmin(tx, actor)
}

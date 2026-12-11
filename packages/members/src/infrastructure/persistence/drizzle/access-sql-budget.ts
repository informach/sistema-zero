import { sql } from 'drizzle-orm'
import { FamilyDependencyUnavailableError } from '../../../domain/access-rights/family-dependency.errors'
import type { AccessSourceTransaction } from './access-source-ledger'

type Authority = { remainingMs(): number; assertCurrent(): unknown }

export async function setAccessSqlBudget(tx: AccessSourceTransaction, milliseconds: number) {
  if (!Number.isInteger(milliseconds) || milliseconds < 1 || milliseconds > 2000)
    throw new FamilyDependencyUnavailableError()
  await tx.execute(
    sql`select set_config('statement_timeout',${`${milliseconds}ms`},true),set_config('lock_timeout',${`${milliseconds}ms`},true)`,
  )
}

/** O mesmo orçamento original antes de SQL e depois de cada espera; nunca uma janela nova. */
export function accessSqlBudget(tx: AccessSourceTransaction, authority?: Authority) {
  return async () => {
    if (!authority) return
    await setAccessSqlBudget(tx, authority.remainingMs())
    authority.assertCurrent()
  }
}

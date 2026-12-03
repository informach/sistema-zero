import { sql } from 'drizzle-orm'
import type { QualifiedFamilyLibraryDirectory } from '../../../domain/ports/family-library-directory.port'
import { FamilyLibrarySourceUnavailableError } from '../../../domain/pricing/family-library-source.errors'
import type { Database } from './db'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
/** A conexão e as travas consomem o prazo original; nada consulta Members dentro desta TX. */
export async function configureFamilyLibraryWindow(
  tx: Transaction,
  proof: QualifiedFamilyLibraryDirectory,
) {
  const at = proof.assertCurrent(),
    remaining = Math.ceil(proof.deadline - at)
  if (!Number.isFinite(remaining) || remaining <= 0 || remaining > 2000)
    throw new FamilyLibrarySourceUnavailableError()
  await tx.execute(
    sql`select set_config('statement_timeout', ${`${remaining}ms`}, true), set_config('lock_timeout', ${`${remaining}ms`}, true)`,
  )
  proof.assertCurrent()
}
export function familyLibrarySqlTimeout(error: unknown) {
  const seen = new Set<unknown>()
  let current: unknown = error
  while (current && typeof current === 'object' && !seen.has(current)) {
    seen.add(current)
    const code: unknown = Reflect.get(current, 'code')
    if (typeof code === 'string' && ['57014', '55P03', '40001', '40P01'].includes(code)) return true
    current = Reflect.get(current, 'cause')
  }
  return false
}

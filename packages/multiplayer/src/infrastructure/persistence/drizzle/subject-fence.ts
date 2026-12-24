import { sql } from 'drizzle-orm'

/** O nome da recusa do gatilho da 0029: a pessoa tem lápide (MP-55). */
export const SUBJECT_PURGED_CONSTRAINT = 'subject_purged'

/**
 * A recusa do banco para quem foi excluído, procurada na cadeia de causas (o Drizzle embrulha o
 * erro do driver). Só o nome da restrição conta; a mensagem nunca é lida.
 */
export function isSubjectPurgedError(error: unknown): boolean {
  let current: unknown = error
  for (let depth = 0; depth < 5 && current; depth++) {
    if (
      typeof current === 'object' &&
      'constraint_name' in current &&
      (current as { constraint_name?: unknown }).constraint_name === SUBJECT_PURGED_CONSTRAINT
    )
      return true
    current = current instanceof Error ? current.cause : undefined
  }
  return false
}

/**
 * A trava EXCLUSIVA da lápide de uma pessoa (a mesma chave que os gatilhos tomam compartilhada).
 * Quem grava a lápide toma as travas em ordem de id, para duas exclusões não se cruzarem.
 */
export function purgeLock(subjectId: string) {
  return sql`select pg_advisory_xact_lock(hashtextextended(${`mp.purge:${subjectId}`},0))`
}

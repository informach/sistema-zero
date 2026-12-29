/**
 * O drizzle-orm (≥ 0.44) ENVELOPA o erro do driver em `DrizzleQueryError`, com o `PostgresError`
 * original em `cause`: checar `code` só no topo nunca casa. Caminha a cadeia de `cause` (com teto),
 * como os outros serviços.
 */
export function pgErrorCode(error: unknown): string | null {
  let current: unknown = error
  for (let depth = 0; depth < 5 && typeof current === 'object' && current !== null; depth++) {
    const code = (current as { code?: unknown }).code
    if (typeof code === 'string' && /^[0-9A-Z]{5}$/.test(code)) return code
    current = (current as { cause?: unknown }).cause
  }
  return null
}

/** 23505 = unique_violation. */
export function isUniqueViolation(error: unknown): boolean {
  return pgErrorCode(error) === '23505'
}

/**
 * O nome da constraint de um 23505 (a mesma caminhada de `cause`): distingue qual único venceu
 * quando a tabela tem vários (lote 16: a vaga, o e-mail, a conta e a inscrição das cortesias).
 */
export function uniqueConstraintName(error: unknown): string | null {
  let current: unknown = error
  for (let depth = 0; depth < 5 && typeof current === 'object' && current !== null; depth++) {
    const c = current as {
      code?: unknown
      constraint_name?: unknown
      constraint?: unknown
      cause?: unknown
    }
    if (c.code === '23505') {
      const name = c.constraint_name ?? c.constraint
      return typeof name === 'string' ? name : null
    }
    current = c.cause
  }
  return null
}

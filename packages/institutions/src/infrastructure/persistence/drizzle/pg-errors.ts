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

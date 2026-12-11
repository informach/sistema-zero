function sqlFailureMatches(
  cause: unknown,
  codes: readonly string[],
  constraints?: readonly string[],
): boolean {
  const seen = new Set<unknown>()
  let current: unknown = cause
  while (current && typeof current === 'object' && !seen.has(current)) {
    seen.add(current)
    if (
      'code' in current &&
      codes.includes(String(current.code)) &&
      (!constraints ||
        ('constraint_name' in current && constraints.includes(String(current.constraint_name))))
    )
      return true
    current = 'cause' in current ? current.cause : null
  }
  return false
}

/** Only lock/statement deadline failures; schema, data and programming errors are not transient facts. */
export function isSqlWindowFailure(cause: unknown): boolean {
  return sqlFailureMatches(cause, ['55P03', '57014'])
}

/** Usar depois do rollback completo; nunca continuar ou repetir dentro da transação abortada. */
export function isSqlTransientFailure(cause: unknown): boolean {
  return sqlFailureMatches(cause, ['55P03', '57014', '40P01'])
}

export function isSqlConstraintFailure(cause: unknown, constraints: readonly string[]): boolean {
  return sqlFailureMatches(cause, ['23505'], constraints)
}

export function isSqlUniqueFailure(cause: unknown): boolean {
  return sqlFailureMatches(cause, ['23505'])
}

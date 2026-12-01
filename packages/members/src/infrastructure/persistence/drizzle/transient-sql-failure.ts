/** Drizzle may wrap the driver error more than once; never classify by its message. */
export function sqlFailureMatches(cause: unknown, codes: readonly string[]): boolean {
  const seen = new Set<unknown>()
  while (cause && typeof cause === 'object' && !seen.has(cause)) {
    seen.add(cause)
    if ('code' in cause && typeof cause.code === 'string' && codes.includes(cause.code)) return true
    cause = 'cause' in cause ? cause.cause : null
  }
  return false
}

export function transientSqlFailure(cause: unknown): boolean {
  return sqlFailureMatches(cause, ['55P03', '57014'])
}

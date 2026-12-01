/** Drizzle may wrap the driver error more than once; never classify by its message. */
export function transientSqlFailure(cause: unknown): boolean {
  const seen = new Set<unknown>()
  while (cause && typeof cause === 'object' && !seen.has(cause)) {
    seen.add(cause)
    if ('code' in cause && (cause.code === '55P03' || cause.code === '57014')) return true
    cause = 'cause' in cause ? cause.cause : null
  }
  return false
}

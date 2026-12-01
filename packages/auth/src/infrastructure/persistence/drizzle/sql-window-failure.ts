/** Only lock/statement deadline failures; schema, data and programming errors are not transient facts. */
export function isSqlWindowFailure(cause: unknown): boolean {
  const seen = new Set<unknown>()
  let current: unknown = cause
  while (current && typeof current === 'object' && !seen.has(current)) {
    seen.add(current)
    if ('code' in current && ['55P03', '57014'].includes(String(current.code))) return true
    current = 'cause' in current ? current.cause : null
  }
  return false
}

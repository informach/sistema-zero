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

/**
 * A espera de trava que venceu (55P03), o prazo do comando (57014) e o impasse (40P01, lote V7a2):
 * nos três o Postgres desfaz a transação inteira. Quem chama converte só DEPOIS de a transação
 * rejeitar, e devolve um erro de "tente de novo" (503): repetir é refazer o pedido do zero, nunca
 * continuar uma transação pela metade.
 */
export function transientSqlFailure(cause: unknown): boolean {
  return sqlFailureMatches(cause, ['55P03', '57014', '40P01'])
}

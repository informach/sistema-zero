import { DrizzleQueryError } from 'drizzle-orm/errors'
import postgres from 'postgres'

/** Apenas o diagnóstico técnico; query, parâmetros e causas nunca entram no erro emitido. */
export function databaseErrorForTelemetry(error: unknown): unknown {
  const pending: unknown[] = [error]
  let database = false
  let sqlState: string | undefined
  const visited = new Set<Error>()
  while (pending.length) {
    const current = pending.pop()
    if (!(current instanceof Error) || visited.has(current)) continue
    visited.add(current)
    if (current instanceof DrizzleQueryError) database = true
    if (current instanceof postgres.PostgresError) {
      database = true
      if (/^[A-Z0-9]{5}$/.test(current.code)) sqlState = current.code
    }
    pending.push(current.cause)
    if (current instanceof AggregateError) {
      const nested: unknown = current.errors
      if (Array.isArray(nested)) pending.push(...nested)
    }
  }
  if (!database) return error
  const safe = new Error(`Falha de persistência${sqlState ? ` (${sqlState})` : ''}.`)
  safe.name = 'DatabaseError'
  if (error instanceof Error && typeof error.stack === 'string') {
    const header = `${error.name}: ${error.message}`
    if (error.stack.startsWith(header)) {
      const frames = error.stack
        .slice(header.length)
        .split('\n')
        .filter((line) => /^\s+at\s/.test(line))
      if (frames.length) safe.stack = `${safe.name}: ${safe.message}\n${frames.join('\n')}`
    }
  }
  return safe
}

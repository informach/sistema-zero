import postgres from 'postgres'

/** Read driver diagnostics explicitly; Bun 1.3.11's deep async Error matcher can remain pending. */
export async function sqlRejection(operation: PromiseLike<unknown>) {
  try {
    await operation
  } catch (error) {
    let current: unknown = error
    for (let depth = 0; depth < 4; depth++) {
      // Owner packages may pin different postgres.js versions; diagnostics cross that boundary.
      if (
        current instanceof Error &&
        (current instanceof postgres.PostgresError || current.name === 'PostgresError') &&
        'code' in current &&
        typeof current.code === 'string' &&
        /^[0-9A-Z]{5}$/.test(current.code)
      )
        return {
          code: current.code,
          constraint:
            'constraint_name' in current && typeof current.constraint_name === 'string'
              ? current.constraint_name
              : undefined,
        }
      if (!(current instanceof Error) || !current.cause) break
      current = current.cause
    }
    throw error
  }
  throw new Error('O banco aceitou uma operação que deveria recusar.')
}

import postgres from 'postgres'

/** Read driver diagnostics explicitly; Bun 1.3.11's deep async Error matcher can remain pending. */
export async function sqlRejection(operation: PromiseLike<unknown>) {
  try {
    await operation
  } catch (error) {
    let current: unknown = error
    for (let depth = 0; depth < 4; depth++) {
      if (current instanceof postgres.PostgresError)
        return { code: current.code, constraint: current.constraint_name }
      if (!(current instanceof Error) || !current.cause) break
      current = current.cause
    }
    throw error
  }
  throw new Error('O banco aceitou uma operação que deveria recusar.')
}

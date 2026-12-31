/**
 * Os campos de erro dos registros do serviço (falha de 30/12/2026, MP-23). Antes os registros
 * levavam só o `name` (`Error`), e um `lock timeout` do Postgres ficava igual a qualquer outra
 * falha. Agora sai também o que o banco disse, sem nenhum dado de pessoa:
 * - `sqlstate`: o código de cinco caracteres do Postgres (55P03 = trava não veio no prazo);
 * - `dbMessage`: a frase do Postgres, com todo trecho entre aspas trocado por `"…"` (é ali que o
 *   Postgres põe valores) e cortada em 160 caracteres;
 * - `dbConstraint` e `dbTable`: nomes do esquema, quando o Postgres os informa.
 * O `detail`, o `where` e os parâmetros do comando nunca saem (podem ter valores).
 * O campo não se chama `code`: a redação do MP-55 apaga todo campo terminado em `code`.
 */
export interface ErrorLogFields {
  name: string
  sqlstate?: string
  dbMessage?: string
  dbConstraint?: string
  dbTable?: string
}

const SQLSTATE = /^[0-9A-Z]{5}$/
const MAX_MESSAGE = 160
/** Quantos `cause` a busca segue (o Drizzle embrulha o erro do driver). */
const MAX_DEPTH = 5

/** O erro do Postgres na cadeia de causas, ou `null`. */
export function postgresErrorOf(error: unknown): {
  code: string
  message: string
  constraint: string | null
  table: string | null
} | null {
  let current: unknown = error
  for (let depth = 0; depth < MAX_DEPTH && current && typeof current === 'object'; depth++) {
    const candidate = current as {
      code?: unknown
      message?: unknown
      severity?: unknown
      constraint_name?: unknown
      table_name?: unknown
      cause?: unknown
    }
    // O erro do driver tem `severity` (ERROR, FATAL...) e o SQLSTATE em `code`; um erro de rede do
    // Node também tem `code` (ECONNRESET), mas nunca na forma de cinco caracteres com `severity`.
    if (
      typeof candidate.code === 'string' &&
      SQLSTATE.test(candidate.code) &&
      typeof candidate.severity === 'string'
    )
      return {
        code: candidate.code,
        message: typeof candidate.message === 'string' ? candidate.message : '',
        constraint:
          typeof candidate.constraint_name === 'string' ? candidate.constraint_name : null,
        table: typeof candidate.table_name === 'string' ? candidate.table_name : null,
      }
    current = candidate.cause
  }
  return null
}

/** `true` quando o banco cancelou o comando porque a trava não veio no prazo (`lock_timeout`). */
export function isLockTimeout(error: unknown): boolean {
  return postgresErrorOf(error)?.code === '55P03'
}

export function errorLogFields(error: unknown): ErrorLogFields {
  const fields: ErrorLogFields = { name: error instanceof Error ? error.name : 'unknown' }
  const database = postgresErrorOf(error)
  if (!database) return fields
  fields.sqlstate = database.code
  const message = database.message.replace(/"[^"]*"/g, '"…"').slice(0, MAX_MESSAGE)
  if (message) fields.dbMessage = message
  if (database.constraint) fields.dbConstraint = database.constraint
  if (database.table) fields.dbTable = database.table
  return fields
}

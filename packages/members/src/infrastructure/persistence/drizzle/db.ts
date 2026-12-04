import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { schema } from './schema'

export type Database = PostgresJsDatabase<typeof schema>
/** Public SQL capabilities shared by a root connection and its real Drizzle transaction. */
export type MembersDatabaseExecutor = Pick<
  Database,
  | 'select'
  | 'selectDistinct'
  | 'insert'
  | 'update'
  | 'delete'
  | 'execute'
  | 'transaction'
  | '$with'
  | 'with'
>

/** Cliente postgres.js cru — usado pelo probe de readiness e pelo advisory lock da limpeza. */
export type PgClient = ReturnType<typeof postgres>

export interface DbConnection {
  db: Database
  sql: PgClient
  close: () => Promise<void>
}

/** Conexão PostgreSQL via postgres-js (rápido e compatível com Bun). */
export function createDbConnection(
  connectionString: string,
  opts: {
    max?: number
    idleTimeoutSeconds?: number
    connectTimeoutSeconds?: number
    statementTimeoutMs?: number
    idleInTransactionTimeoutMs?: number
    /** TLS na conexão (default off — rede privada). `true` → `ssl: 'require'`. */
    ssl?: boolean
  } = {},
): DbConnection {
  const statementTimeoutMs = opts.statementTimeoutMs ?? 30_000
  const idleInTransactionTimeoutMs = opts.idleInTransactionTimeoutMs ?? 30_000

  const client = postgres(connectionString, {
    max: opts.max ?? 10,
    idle_timeout: opts.idleTimeoutSeconds ?? 20,
    connect_timeout: opts.connectTimeoutSeconds ?? 10,
    ssl: opts.ssl ? 'require' : false,
    connection: {
      session_preload_libraries: 'auto_explain',
      'auto_explain.log_min_duration': '100ms',
      'auto_explain.log_nested_statements': 'on',
      'auto_explain.log_analyze': 'on',
      'auto_explain.log_buffers': 'on',
      statement_timeout: statementTimeoutMs,
      idle_in_transaction_session_timeout: idleInTransactionTimeoutMs,
    },
  })

  const db = drizzle(client, { schema, casing: 'snake_case' })

  return {
    db,
    sql: client,
    close: () => client.end({ timeout: 5 }),
  }
}

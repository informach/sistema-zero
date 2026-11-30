import postgres from 'postgres'

export type HostingBenefitsAuditSql = ReturnType<typeof postgres>

/** Dedicated audit transport. No application schema/UI dependencies or environment fallbacks. */
export function createHostingBenefitsAuditConnection(url: string) {
  const sql = postgres(url, {
    max: 1,
    onnotice() {},
    connection: {
      default_transaction_read_only: true,
      statement_timeout: 5000,
      lock_timeout: 1500,
      idle_in_transaction_session_timeout: 10_000,
    },
  })
  return { sql, close: () => sql.end({ timeout: 5 }) }
}

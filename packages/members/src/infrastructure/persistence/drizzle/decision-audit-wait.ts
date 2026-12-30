import type { Logger } from '@sistemazero/core/logging'
import type { PgClient } from './db'

/** Apenas em staging. Uma amostra agregada das escritas desta aplicação em
 * andamento. Sem texto de consulta, ids, endereço de conexão ou dados de perfil.
 * Um pool ocupado pode responder depois do commit. Nesse caso não inferir a causa. */
export function observeAuditWait(pool: PgClient, logger: Logger) {
  let busy = false
  let next = 0
  async function sample() {
    if (busy || performance.now() < next) return
    busy = true
    const started = performance.now()
    next = started + 30_000
    try {
      const [counts] = await pool`
        select count(*)::int as active,
          count(*) filter (where wait_event like 'WAL%' or wait_event = 'SyncRep')::int as wal,
          count(*) filter (where wait_event_type = 'Lock')::int as locks,
          count(*) filter (where wait_event_type = 'IO')::int as io,
          round(1000 * extract(epoch from clock_timestamp() - min(query_start)))::int as oldest_ms
        from pg_stat_activity
        where datname = current_database() and usename = current_user
          and state = 'active' and pid <> pg_backend_pid()
          and query like 'insert into members.access_decision_audit%'`
      if (counts)
        logger.info('access.audit.wait', {
          active: counts.active,
          wal: counts.wal,
          locks: counts.locks,
          io: counts.io,
          // Separar a duração observada pelo PostgreSQL da espera da própria sonda.
          oldestStatementMs: counts.oldest_ms,
          sampleMs: Math.round(performance.now() - started),
        })
    } catch {
      // A amostragem não participa da decisão nem do resultado da gravação.
    } finally {
      busy = false
    }
  }
  return () => {
    if (busy || performance.now() < next) return
    const timer = setTimeout(() => void sample(), 400)
    return () => clearTimeout(timer)
  }
}

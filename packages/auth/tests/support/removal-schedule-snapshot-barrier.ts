import { randomUUID } from 'node:crypto'
import { sql } from 'drizzle-orm'
import type { Database, DbConnection } from '../../src/infrastructure/persistence/drizzle/db'

/**
 * PostgreSQL real: a política de SELECT pausa depois de abrir o snapshot, antes do lock
 * da operação. A outra conexão (dona do banco descartável) publica um lease nesse intervalo.
 * Não altera o SQL do repositório, não simula resultados e não executa remoções.
 */
export async function removalScheduleSnapshotBarrier(
  connection: DbConnection,
  operationId: string,
) {
  const suffix = randomUUID().replaceAll('-', ''),
    role = `qa_claim_${suffix}`,
    func = `qa_claim_snapshot_${suffix}`,
    policy = `qa_claim_read_${suffix}`,
    insertPolicy = `qa_claim_insert_${suffix}`,
    updatePolicy = `qa_claim_update_${suffix}`,
    key = `qa-claim-snapshot:${suffix}`
  if (!/^[0-9a-f-]{36}$/.test(operationId)) throw new Error('Operação de teste inválida.')
  const [before] = await connection.sql<{ enabled: boolean }[]>`
    select relrowsecurity as enabled from pg_class where oid='auth.adult_removal_execution'::regclass`
  if (!before || before.enabled)
    throw new Error('A prova exige a tabela descartável sem política anterior.')
  await connection.sql.unsafe(`create role "${role}"`)
  let policyInstalled = false
  try {
    await connection.sql.unsafe(`grant usage on schema auth to "${role}"`)
    await connection.sql.unsafe(`grant select,update on auth.adult_removal_operations to "${role}"`)
    await connection.sql.unsafe(`grant select on auth.adult_removal_finalizations to "${role}"`)
    await connection.sql.unsafe(
      `grant select,insert,update on auth.adult_removal_execution to "${role}"`,
    )
    await connection.sql.unsafe(`create function auth."${func}"(candidate uuid) returns boolean language plpgsql volatile as $$
      begin
        if candidate='${operationId}'::uuid then
          perform pg_advisory_xact_lock(hashtextextended('${key}',0));
        end if;
        return true;
      end $$`)
    await connection.sql.unsafe(
      `create policy "${policy}" on auth.adult_removal_execution for select to "${role}" using(auth."${func}"(operation_id))`,
    )
    await connection.sql.unsafe(
      `create policy "${insertPolicy}" on auth.adult_removal_execution for insert to "${role}" with check(true)`,
    )
    await connection.sql.unsafe(
      `create policy "${updatePolicy}" on auth.adult_removal_execution for update to "${role}" using(true) with check(true)`,
    )
    await connection.sql.unsafe(
      'alter table auth.adult_removal_execution enable row level security',
    )
    policyInstalled = true
  } catch (cause) {
    await connection.sql.unsafe(`drop owned by "${role}"`)
    await connection.sql.unsafe(`drop function if exists auth."${func}"(uuid)`)
    await connection.sql.unsafe(`drop role "${role}"`)
    throw cause
  }

  const entered = Promise.withResolvers<number>(),
    release = Promise.withResolvers<void>(),
    holder = connection.sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${key},0))`
      const [row] = await tx<{ pid: number }[]>`select pg_backend_pid() as pid`
      if (!row) throw new Error('PID do bloqueio ausente.')
      entered.resolve(row.pid)
      await release.promise
    }),
    holderPid = await entered.promise
  const database: Pick<Database, 'transaction'> = {
    transaction: (work, config) =>
      connection.db.transaction(async (tx) => {
        await tx.execute(sql.raw(`set local role "${role}"`))
        return work(tx)
      }, config),
  }
  return {
    database,
    async waitUntilBlocked() {
      const deadline = performance.now() + 1000
      while (performance.now() < deadline) {
        const [row] = await connection.sql<{ waiting: boolean }[]>`
          select exists(select 1 from pg_stat_activity where datname=current_database()
            and ${holderPid}::int=any(pg_blocking_pids(pid))) as waiting`
        if (row?.waiting) return
        await Bun.sleep(5)
      }
      throw new Error('O SELECT não alcançou a barreira de snapshot.')
    },
    async release() {
      release.resolve()
      await holder
    },
    async close() {
      release.resolve()
      await holder
      if (policyInstalled) {
        await connection.sql.unsafe(
          'alter table auth.adult_removal_execution disable row level security',
        )
        await connection.sql.unsafe(`drop policy "${policy}" on auth.adult_removal_execution`)
        await connection.sql.unsafe(`drop policy "${insertPolicy}" on auth.adult_removal_execution`)
        await connection.sql.unsafe(`drop policy "${updatePolicy}" on auth.adult_removal_execution`)
      }
      await connection.sql.unsafe(`drop function auth."${func}"(uuid)`)
      await connection.sql.unsafe(`drop owned by "${role}"`)
      await connection.sql.unsafe(`drop role "${role}"`)
    },
  }
}

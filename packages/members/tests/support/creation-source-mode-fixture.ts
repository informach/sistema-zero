import { randomUUID } from 'node:crypto'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'

/**
 * Virada, lote V5: põe a fonte global das criações em `canonical` num banco DESCARTÁVEL de teste,
 * como a ativação da V7 faria. A CHECK de hoje só aceita operações `frozen/1` e o leitor do registro
 * da ativação (V2) ainda não existe: a fixture tira a CHECK neste banco e grava uma operação mínima
 * com o mesmo id, modo e versão (a chave estrangeira da linha de controle confere). A régua dos
 * transportes canônicos (`assertCanonicalCreationSource`) lê só a linha de controle. Nunca use num
 * banco compartilhado.
 */
export async function simulateCanonicalCreationSource(connection: Pick<DbConnection, 'sql'>) {
  const sql = connection.sql
  await sql.unsafe(
    'alter table members.creation_source_operations drop constraint if exists creation_source_operations_state_check',
  )
  const activation = randomUUID()
  await sql`insert into members.creation_source_operations
    (id,actor_id,actor_session_id,request_hash,mode,version,record,record_hash,created_at)
    values (${activation},${randomUUID()},${randomUUID()},${'a'.repeat(64)},'canonical',2,'{}'::jsonb,${'b'.repeat(64)},now())`
  await sql`update members.creation_source_controls
    set mode='canonical', version=2, operation_id=${activation} where id='creations'`
  return activation
}

/**
 * Troca a fonte entre `legacy` e `canonical` no banco descartável, para as provas que gravam a
 * semente no V1 (só em `legacy`, pelo gatilho 0219) e depois leem ou gravam no canônico.
 */
export async function useCreationSourceMode(
  connection: Pick<DbConnection, 'sql'>,
  mode: 'legacy' | 'canonical',
) {
  const sql = connection.sql
  if (mode === 'legacy') {
    await sql`update members.creation_source_controls
      set mode='legacy', version=0, operation_id=null where id='creations'`
    return
  }
  const [existing] = await sql<{ id: string }[]>`select id from members.creation_source_operations
    where mode='canonical' and version=2 limit 1`
  if (!existing) {
    await simulateCanonicalCreationSource(connection)
    return
  }
  await sql`update members.creation_source_controls
    set mode='canonical', version=2, operation_id=${existing.id} where id='creations'`
}

/**
 * Roda `work` com a fonte no modo pedido e devolve a linha de controle EXATA de antes (modo, versão e
 * operação: também uma pausa `frozen` de um corte em andamento), mesmo se `work` falhar.
 */
export async function withCreationSourceMode<T>(
  connection: Pick<DbConnection, 'sql'>,
  mode: 'legacy' | 'canonical',
  work: () => Promise<T>,
): Promise<T> {
  const sql = connection.sql
  const [previous] = await sql<{ mode: string; version: number; operationId: string | null }[]>`
    select mode, version, operation_id::text as "operationId"
    from members.creation_source_controls where id='creations'`
  if (!previous) throw new Error('A linha de controle da fonte das criações não existe.')
  await useCreationSourceMode(connection, mode)
  try {
    return await work()
  } finally {
    await sql`update members.creation_source_controls
      set mode=${previous.mode}, version=${previous.version}, operation_id=${previous.operationId}
      where id='creations'`
  }
}

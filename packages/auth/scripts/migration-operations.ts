import type postgres from 'postgres'

type Sql = ReturnType<typeof postgres>

/** Published but never applied in staging/production; original artifacts remain archived. */
export const SUPERSEDED_AUTH_MIGRATIONS = [
  {
    tag: '0049_cold_forgotten_one',
    hash: 'e598748fe70a7ad784d05be063624634f5c8c4a1687c46f072dfa4bd43bd5a5a',
  },
  {
    tag: '0050_stale_bulldozer',
    hash: 'ed4deb558e7fcbe44a4c628cd295b36dd07cbd8e3d1986593d82cbe70ead51f3',
  },
] as const

export async function assertAuthMigrationLineage(sql: Sql) {
  const [journal] = await sql<
    { name: string | null }[]
  >`select to_regclass('drizzle.auth_migrations')::text as name`
  if (!journal?.name) return
  const applied = await sql<{ hash: string }[]>`select hash from drizzle.auth_migrations`
  const conflict = SUPERSEDED_AUTH_MIGRATIONS.find((migration) =>
    applied.some((row) => row.hash === migration.hash),
  )
  if (conflict)
    throw new Error(
      `O banco aplicou ${conflict.tag}. A cadeia substituta não pode ser aplicada automaticamente. Preserve os dados e revise a linhagem; não altere hashes ou carimbos.`,
    )
}

export const PROFILE_REQUEST_INDEXES = [
  { name: 'profile_creation_intents_unacknowledged_idx', table: 'profile_creation_intents' },
  { name: 'profile_admission_changes_unacknowledged_idx', table: 'profile_admission_changes' },
] as const
type Spec = (typeof PROFILE_REQUEST_INDEXES)[number]
type IndexState = {
  table_schema: string
  table_name: string
  method: string
  valid: boolean
  ready: boolean
  unique: boolean
  key_count: number
  attribute_count: number
  plain: boolean
  standard_keys: boolean
  columns: string[]
  predicate: string | null
}

async function readIndex(sql: Sql, spec: Spec): Promise<IndexState | null> {
  const [row] = await sql<
    IndexState[]
  >`select ns.nspname as table_schema, tab.relname as table_name,
    am.amname as method, i.indisvalid as valid, i.indisready as ready, i.indisunique as "unique",
    i.indnkeyatts::int as key_count, i.indnatts::int as attribute_count,
    i.indexprs is null as plain, pg_get_expr(i.indpred,i.indrelid) as predicate,
    (select bool_and(flags.value=0) from unnest(i.indoption::smallint[]) as flags(value))
      and (select bool_and(collations.value=0) from unnest(i.indcollation::oid[]) as collations(value))
      and (select bool_and(opc.opcdefault and opc.opcintype='uuid'::regtype and opc.opcmethod=idx.relam)
        from unnest(i.indclass::oid[]) as classes(oid) join pg_opclass opc on opc.oid=classes.oid)
      as standard_keys,
    array(select a.attname::text from unnest(i.indkey::smallint[]) with ordinality as k(attnum,position)
      join pg_attribute a on a.attrelid=i.indrelid and a.attnum=k.attnum
      where k.position<=i.indnkeyatts order by k.position) as columns
    from pg_index i join pg_class idx on idx.oid=i.indexrelid
    join pg_namespace ins on ins.oid=idx.relnamespace
    join pg_class tab on tab.oid=i.indrelid join pg_namespace ns on ns.oid=tab.relnamespace
    join pg_am am on am.oid=idx.relam where ins.nspname='auth' and idx.relname=${spec.name}`
  return row ?? null
}

function matches(row: IndexState, spec: Spec) {
  return (
    row.table_schema === 'auth' &&
    row.table_name === spec.table &&
    row.method === 'btree' &&
    !row.unique &&
    row.key_count === 2 &&
    row.attribute_count === 2 &&
    row.plain &&
    row.standard_keys &&
    JSON.stringify(row.columns) === JSON.stringify(['user_id', 'request_id']) &&
    row.predicate?.replace(/[()\s"]/g, '').toLowerCase() === 'acknowledged_atisnull'
  )
}

/** Explicit deployment operation, outside any transaction. Never called by application boot. */
export async function ensureProfileRequestIndexes(sql: Sql) {
  for (const spec of PROFILE_REQUEST_INDEXES) {
    const existing = await readIndex(sql, spec)
    if (existing && !matches(existing, spec))
      throw new Error(
        `O índice auth.${spec.name} tem definição inesperada. Nenhum índice foi substituído.`,
      )
    if (existing?.valid && existing.ready) continue
    // A cancelled concurrent build can leave a matching but invalid index.
    // Only this exact owned definition is eligible for automatic retry.
    if (existing) await sql.unsafe(`DROP INDEX CONCURRENTLY IF EXISTS "auth"."${spec.name}"`)
    await sql.unsafe(
      `CREATE INDEX CONCURRENTLY IF NOT EXISTS "${spec.name}" ON "auth"."${spec.table}" USING btree ("user_id","request_id") WHERE "acknowledged_at" IS NULL`,
    )
    const complete = await readIndex(sql, spec)
    if (!complete || !matches(complete, spec) || !complete.valid || !complete.ready)
      throw new Error(
        `O índice auth.${spec.name} não ficou válido. O deploy deve permanecer bloqueado.`,
      )
  }
}

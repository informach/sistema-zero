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

/** Unapplied private tail consolidated by official generation; exact originals remain in cc1f327d6d. */
export const SUPERSEDED_FAMILY_GOVERNANCE_MIGRATIONS = [
  {
    tag: '0068_learner_removal_guardian_consent',
    hash: 'bcb461ea7409ff53026ecaf64a747f711c57668485069cfaaa0eebb47a8f553e',
  },
  {
    tag: '0069_profile_merge_guardian_consent',
    hash: '40f86be7478eec53b1eb0c1bbad2581a5913aba146f1eef96be5014e562e5da7',
  },
  {
    tag: '0070_learner_removal_private_consents',
    hash: '6a6aa7a1c492a5c554ef5c04cc5034733ff3197aebc82d95a29b4c7169a252cb',
  },
  {
    tag: '0071_profile_merge_staff_cases',
    hash: 'c9bdc2c644928687dc79e0dda671ea992a49ff32cc664ab81ad258004e4dd693',
  },
  {
    tag: '0072_family_dependency_changes',
    hash: '0ac009dc194930c24f6fef2ada6eb415a597072e5f34b489591e33694ea7e6ef',
  },
] as const

/** Generated normal index in d0c295d379, never applied in staging; exact artifacts are archived. */
export const SUPERSEDED_OPERATIONAL_INDEX_MIGRATIONS = [
  {
    tag: '0069_profile_merge_history_lookup',
    hash: '2c325cb5589d8859f70610954e1cd6360c629182e843e58931279e0b0324b07f',
  },
] as const

export async function assertAuthMigrationLineage(sql: Sql) {
  const [journal] = await sql<
    { name: string | null }[]
  >`select to_regclass('drizzle.auth_migrations')::text as name`
  if (!journal?.name) return
  const applied = await sql<{ hash: string }[]>`select hash from drizzle.auth_migrations`
  const conflict = [
    ...SUPERSEDED_AUTH_MIGRATIONS,
    ...SUPERSEDED_FAMILY_GOVERNANCE_MIGRATIONS,
    ...SUPERSEDED_OPERATIONAL_INDEX_MIGRATIONS,
  ].find((migration) => applied.some((row) => row.hash === migration.hash))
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
type IndexIdentity = Readonly<{ name: string; table: string }>

export const LEARNER_REMOVAL_CONSENSUS_INDEX = {
  name: 'learner_removal_operations_consensus_live_uq',
  table: 'learner_removal_operations',
} as const
export const PROFILE_MERGE_HISTORY_INDEX = {
  name: 'profile_merge_runs_pair_history_idx',
  table: 'profile_merge_runs',
} as const
const LIVE_REMOVAL_STATES = ['awaiting_consents', 'scheduled', 'erasing', 'review'] as const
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
  default_keys: boolean
  zero_collations: boolean
  key_options: number[]
  key_types: string[]
  columns: string[]
  predicate: string | null
}

async function readIndex(sql: Sql, spec: IndexIdentity): Promise<IndexState | null> {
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
    (select bool_and(opc.opcdefault and opc.opcmethod=idx.relam)
      from unnest(i.indclass::oid[]) as classes(oid) join pg_opclass opc on opc.oid=classes.oid)
      as default_keys,
    (select bool_and(collations.value=0) from unnest(i.indcollation::oid[]) as collations(value))
      as zero_collations,
    array(select flags.value::int from unnest(i.indoption::smallint[]) with ordinality as flags(value,position)
      order by flags.position) as key_options,
    array(select opc.opcintype::regtype::text from unnest(i.indclass::oid[]) with ordinality as classes(oid,position)
      join pg_opclass opc on opc.oid=classes.oid order by classes.position) as key_types,
    array(select a.attname::text from unnest(i.indkey::smallint[]) with ordinality as k(attnum,position)
      join pg_attribute a on a.attrelid=i.indrelid and a.attnum=k.attnum
      where k.position<=i.indnkeyatts order by k.position) as columns
    from pg_index i join pg_class idx on idx.oid=i.indexrelid
    join pg_namespace ins on ins.oid=idx.relnamespace
    join pg_class tab on tab.oid=i.indrelid join pg_namespace ns on ns.oid=tab.relnamespace
    join pg_am am on am.oid=idx.relam where ins.nspname='auth' and idx.relname=${spec.name}`
  return row ?? null
}

/** Only an exact owned definition may be retried after an interrupted concurrent build. */
async function ensureOperationalIndex(
  sql: Sql,
  spec: IndexIdentity,
  matches: (row: IndexState) => boolean,
  createSql: string,
) {
  const existing = await readIndex(sql, spec)
  if (existing && !matches(existing))
    throw new Error(
      `O índice auth.${spec.name} tem definição inesperada. Nenhum índice foi substituído.`,
    )
  if (existing?.valid && existing.ready) return
  if (existing) await sql.unsafe(`DROP INDEX CONCURRENTLY IF EXISTS "auth"."${spec.name}"`)
  await sql.unsafe(createSql)
  const complete = await readIndex(sql, spec)
  if (!complete || !matches(complete) || !complete.valid || !complete.ready)
    throw new Error(
      `O índice auth.${spec.name} não ficou válido. O deploy deve permanecer bloqueado.`,
    )
}

function matchesRemovalConsensus(row: IndexState) {
  const expected = `state=anyarray[${LIVE_REMOVAL_STATES.map((state) => `'${state}'::text`).join(',')}]`
  return (
    row.table_schema === 'auth' &&
    row.table_name === LEARNER_REMOVAL_CONSENSUS_INDEX.table &&
    row.method === 'btree' &&
    row.unique &&
    row.key_count === 1 &&
    row.attribute_count === 1 &&
    row.plain &&
    row.standard_keys &&
    JSON.stringify(row.columns) === JSON.stringify(['profile_id']) &&
    row.predicate?.replace(/[()\s"]/g, '').toLowerCase() === expected
  )
}

/** Preflight protects an existing table before legacy-index removal; postflight covers a fresh DB. */
export async function ensureLearnerRemovalConsensusIndex(sql: Sql, allowMissingTable = false) {
  const [table] = await sql<{ present: boolean }[]>`
    select to_regclass('auth.learner_removal_operations') is not null as present`
  if (!table?.present) {
    if (allowMissingTable) return
    throw new Error('A tabela Auth de exclusão deve existir antes de liberar o deploy.')
  }
  const spec = LEARNER_REMOVAL_CONSENSUS_INDEX
  // All identifiers and states are fixed by this operational registry; no request input enters DDL.
  const predicate = LIVE_REMOVAL_STATES.map((state) => `'${state}'`).join(',')
  await ensureOperationalIndex(
    sql,
    spec,
    matchesRemovalConsensus,
    `CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS "${spec.name}"
    ON "auth"."${spec.table}" USING btree ("profile_id") WHERE "state" IN (${predicate})`,
  )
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
    await ensureOperationalIndex(
      sql,
      spec,
      (row) => matches(row, spec),
      `CREATE INDEX CONCURRENTLY IF NOT EXISTS "${spec.name}" ON "auth"."${spec.table}" USING btree ("user_id","request_id") WHERE "acknowledged_at" IS NULL`,
    )
  }
}

/** Full ordered history lookup; runs outside Drizzle's transaction under the deployment lock. */
export async function ensureProfileMergeHistoryIndex(sql: Sql) {
  const spec = PROFILE_MERGE_HISTORY_INDEX
  await ensureOperationalIndex(
    sql,
    spec,
    (row) =>
      row.table_schema === 'auth' &&
      row.table_name === spec.table &&
      row.method === 'btree' &&
      !row.unique &&
      row.key_count === 3 &&
      row.attribute_count === 3 &&
      row.plain &&
      row.default_keys &&
      row.zero_collations &&
      row.predicate === null &&
      JSON.stringify(row.columns) ===
        JSON.stringify(['source_profile_id', 'target_profile_id', 'created_at']) &&
      JSON.stringify(row.key_options) === JSON.stringify([0, 0, 3]) &&
      JSON.stringify(row.key_types) ===
        JSON.stringify(['uuid', 'uuid', 'timestamp with time zone']),
    `CREATE INDEX CONCURRENTLY IF NOT EXISTS "${spec.name}" ON "auth"."${spec.table}"
    USING btree ("source_profile_id","target_profile_id","created_at" DESC NULLS FIRST)`,
  )
}

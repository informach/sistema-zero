import { type SQL, sql } from 'drizzle-orm'
import {
  CREATION_HISTORY_SOURCES,
  type CreationHistoryKey,
  type CreationHistorySummary,
  CreationHistorySummarySchema,
} from '../../../domain/creations/creation-history'
import type { Database } from './db'
import {
  creationInventoryFloors,
  creations,
  pintaCausalObjects,
  pintaCausalUnits,
  studioSealedHeads,
  studioSealedObjects,
} from './schema'

type Reader = Pick<Database, 'execute'>
type Source = (typeof CREATION_HISTORY_SOURCES)[number]
interface Definition {
  table: SQL
  scope: CreationHistoryKey['scope']
  tool: SQL
  ref: SQL
}
const definitions: Record<Source, Definition> = {
  creations: {
    table: sql`${creations} t`,
    scope: 'item',
    tool: sql.raw('t.tool::text'),
    ref: sql.raw('t.item_id'),
  },
  inventoryFloors: {
    table: sql`${creationInventoryFloors} t`,
    scope: 'inventory',
    tool: sql.raw('t.tool::text'),
    ref: sql`''::text`,
  },
  studioHeads: {
    table: sql`${studioSealedHeads} t`,
    scope: 'item',
    tool: sql`'studio'::text`,
    ref: sql.raw('t.item_id'),
  },
  studioObjects: {
    table: sql`${studioSealedObjects} t`,
    scope: 'item',
    tool: sql`'studio'::text`,
    ref: sql.raw('t.item_id'),
  },
  pintaUnits: {
    table: sql`${pintaCausalUnits} t`,
    scope: 'causal_unit',
    tool: sql`'pinta'::text`,
    ref: sql.raw('t.op_id::text'),
  },
  pintaObjects: {
    table: sql`${pintaCausalObjects} t`,
    scope: 'item',
    tool: sql`'pinta'::text`,
    ref: sql.raw('t.item_id'),
  },
}
const keyColumns = (d: Definition) =>
  sql`t.user_id, t.audience as physical_audience, ${d.tool} as tool, ${d.scope}::text as scope, ${d.ref} as scope_ref`
const keyOrder = sql.raw(
  'k.user_id, k.physical_audience collate "C", k.tool collate "C", k.scope collate "C", k.scope_ref collate "C"',
)
const keyEquals = (d: Definition, key: CreationHistoryKey) =>
  sql`t.user_id=${key.userId}::uuid and t.audience=${key.physicalAudience} and ${d.tool}=${key.tool} and ${d.scope}::text=${key.scope} and ${d.ref}=${key.scopeRef}`
const afterKey = (d: Definition, key: CreationHistoryKey) =>
  sql`(t.user_id,t.audience collate "C",(${d.tool}) collate "C",${d.scope}::text collate "C",(${d.ref}) collate "C") > (${key.userId}::uuid,${key.physicalAudience}::text collate "C",${key.tool}::text collate "C",${key.scope}::text collate "C",${key.scopeRef}::text collate "C")`

function cohort(after: CreationHistoryKey | null, limit: number) {
  return sql`select k.* from (${sql.join(
    CREATION_HISTORY_SOURCES.map((source) => {
      const d = definitions[source]
      return sql`(select k.* from (select distinct ${keyColumns(d)} from ${d.table} where ${after ? afterKey(d, after) : sql`true`}) k order by ${keyOrder} limit ${limit})`
    }),
    sql` union `,
  )}) k order by ${keyOrder} limit ${limit}`
}
function facts(filter: (d: Definition) => SQL) {
  return sql.join(
    CREATION_HISTORY_SOURCES.map((source) => {
      const d = definitions[source]
      return sql`select ${keyColumns(d)},${source}::text as source,t.account_id as account,
      encode(sha256(convert_to(to_jsonb(t)::text,'UTF8')),'hex') as digest
      from ${d.table} where ${filter(d)}`
    }),
    sql` union all `,
  )
}
const counts = sql.join(
  CREATION_HISTORY_SOURCES.map(
    (source) =>
      sql`count(*) filter (where f.source=${source})::int as ${sql.identifier(`count_${source}`)}`,
  ),
  sql`, `,
)
function summaries(rows: SQL) {
  return sql`select f.user_id,f.physical_audience,f.tool,f.scope,f.scope_ref,${counts},
    count(distinct f.account)::int as origin_count,
    coalesce((array_agg(distinct f.account order by f.account) filter(where f.account is not null))[1:64],'{}'::uuid[]) as origins,
    encode(sha256(convert_to(jsonb_agg(jsonb_build_array(f.source,f.digest) order by f.source collate "C",f.digest collate "C")::text,'UTF8')),'hex') as source_hash
    from (${rows}) f group by f.user_id,f.physical_audience,f.tool,f.scope,f.scope_ref
    order by f.user_id,f.physical_audience collate "C",f.tool collate "C",f.scope collate "C",f.scope_ref collate "C"`
}
interface SummaryRow extends Record<string, unknown> {
  user_id: string
  physical_audience: string
  tool: string
  scope: string
  scope_ref: string
  count_creations: number
  count_inventoryFloors: number
  count_studioHeads: number
  count_studioObjects: number
  count_pintaUnits: number
  count_pintaObjects: number
  origin_count: number
  origins: string[] | string
  source_hash: string
}
function parse(row: SummaryRow): CreationHistorySummary {
  const origins = Array.isArray(row.origins)
    ? row.origins
    : row.origins === '{}'
      ? []
      : row.origins.slice(1, -1).split(',')
  return CreationHistorySummarySchema.parse({
    key: {
      userId: row.user_id,
      physicalAudience: row.physical_audience,
      tool: row.tool,
      scope: row.scope,
      scopeRef: row.scope_ref,
    },
    counts: {
      creations: Number(row.count_creations),
      inventoryFloors: Number(row.count_inventoryFloors),
      studioHeads: Number(row.count_studioHeads),
      studioObjects: Number(row.count_studioObjects),
      pintaUnits: Number(row.count_pintaUnits),
      pintaObjects: Number(row.count_pintaObjects),
    },
    originCount: Number(row.origin_count),
    origins,
    sourceHash: row.source_hash,
  })
}

/** Uma instrução/snapshot; o contexto administrativo exige UTC e limita o orçamento antes do SELECT. */
export async function readCreationHistorySource(
  tx: Reader,
  query: { after: CreationHistoryKey | null; limit: number },
) {
  const rows =
    await tx.execute<SummaryRow>(sql`with cohort as materialized (${cohort(query.after, query.limit + 1)})
    ${summaries(facts((d) => sql`exists(select 1 from cohort k where k.user_id=t.user_id and k.physical_audience=t.audience and k.tool=${d.tool} and k.scope=${d.scope}::text and k.scope_ref=${d.ref})`))}`)
  const all = Array.from(rows).map(parse),
    items = all.slice(0, query.limit)
  return { items, nextCursor: all.length > query.limit ? (items.at(-1)?.key ?? null) : null }
}

/** Reconfere só as chaves capturadas; uma chave ausente não vira fato vazio ou classificação. */
export async function readCreationHistoryKeys(tx: Reader, keys: readonly CreationHistoryKey[]) {
  if (!keys.length) return []
  if (keys.length > 200) throw new Error('Coorte de criações além do limite interno.')
  const rows = await tx.execute<SummaryRow>(
    summaries(
      facts(
        (d) =>
          sql`(${sql.join(
            keys.map((key) => sql`(${keyEquals(d, key)})`),
            sql` or `,
          )})`,
      ),
    ),
  )
  return Array.from(rows).map(parse)
}

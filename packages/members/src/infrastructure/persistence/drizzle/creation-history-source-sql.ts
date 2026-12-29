import { type SQL, sql } from 'drizzle-orm'
import {
  CREATION_HISTORY_SOURCES,
  type CreationHistoryKey,
} from '../../../domain/creations/creation-history'
import {
  creationInventoryFloors,
  creations,
  pintaCausalObjects,
  pintaCausalUnits,
  studioSealedHeads,
  studioSealedObjects,
} from './schema'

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

export { cohort, facts, keyEquals, keyOrder, summaries }
/** Same six-source scanner without a page LIMIT, for a final SQL anti-join. */
export const creationHistoryAllSummariesSql = () => summaries(facts(() => sql`true`))
/** Distinct history keys of the six sources, without hashing row contents (inventory counts). */
export const creationHistoryAllKeysSql = () =>
  sql.join(
    CREATION_HISTORY_SOURCES.map((source) => {
      const d = definitions[source]
      return sql`select ${keyColumns(d)} from ${d.table}`
    }),
    sql` union `,
  )

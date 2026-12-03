import { type SQL, sql } from 'drizzle-orm'
import {
  type CapturePensaHistory,
  PENSA_HISTORY_SOURCES,
  type PensaHistoryItem,
  PensaHistoryItemSchema,
  type PensaHistoryKey,
  PensaHistoryKeySchema,
  type PensaHistorySource,
  pensaHistoryKeyText,
} from '../../../domain/pensa/pensa-history'
import type { Database } from './db'
import {
  aiUsageDaily,
  aiUsageReservations,
  pensaCheckpoints,
  pensaDeletionJobs,
  pensaExecutionEvents,
  pensaMissionProgress,
  pensaOperations,
  pensaPlanDrafts,
  pensaProjectMembers,
  pensaProjectMessages,
  pensaProjectRevisions,
  pensaProjectRoles,
  pensaProjects,
  pensaProviderUsage,
  privateNarrations,
} from './schema'

type Reader = Pick<Database, 'execute'>
interface Definition {
  table: SQL
  parts: SQL
  project: SQL
  where: SQL
}
const project = sql`t.project_id`,
  where = sql`true`,
  id = sql`array[t.id::text]::text[]`
const definitions: Record<PensaHistorySource, Definition> = {
  projects: { table: sql`${pensaProjects} t`, parts: id, project: sql`t.id`, where },
  members: {
    table: sql`${pensaProjectMembers} t`,
    parts: sql`array[t.project_id::text,t.profile_id::text]`,
    project,
    where,
  },
  roles: {
    table: sql`${pensaProjectRoles} t`,
    parts: sql`array[t.project_id::text,t.profile_id::text,t.role::text]`,
    project,
    where,
  },
  revisions: { table: sql`${pensaProjectRevisions} t`, parts: id, project, where },
  drafts: { table: sql`${pensaPlanDrafts} t`, parts: id, project, where },
  progress: {
    table: sql`${pensaMissionProgress} t`,
    parts: sql`array[t.mission_id::text]`,
    project,
    where,
  },
  messages: { table: sql`${pensaProjectMessages} t`, parts: id, project, where },
  events: { table: sql`${pensaExecutionEvents} t`, parts: id, project: sql`t.project_key`, where },
  operations: { table: sql`${pensaOperations} t`, parts: id, project, where },
  checkpoints: { table: sql`${pensaCheckpoints} t`, parts: id, project, where },
  // A NULL project can be a Studio narration or a detached Pensa narration. Never adopt it.
  narrations: { table: sql`${privateNarrations} t`, parts: id, project, where },
  cleanup: { table: sql`${pensaDeletionJobs} t`, parts: id, project: sql`null::uuid`, where },
  reservations: {
    table: sql`${aiUsageReservations} t`,
    parts: id,
    project,
    where: sql`t.feature in ('pensa-planning','pensa-help')`,
  },
  daily: {
    table: sql`${aiUsageDaily} t`,
    parts: sql`array[t.account_id::text,t.day::text,t.feature::text]`,
    project: sql`null::uuid`,
    where: sql`t.feature in ('pensa-planning','pensa-help')`,
  },
  providerUsage: {
    table: sql`${pensaProviderUsage} t`,
    parts: sql`array[t.account_id::text,t.day::text]`,
    project: sql`null::uuid`,
    where,
  },
}
const keyOrder = sql`source collate "C",parts collate "C"`
function keyParts(key: PensaHistoryKey) {
  return sql`array[${sql.join(
    key.parts.map((part) => sql`${part}::text`),
    sql`, `,
  )}]::text[]`
}
function rows(filter: (source: PensaHistorySource, definition: Definition) => SQL, limit?: number) {
  return sql.join(
    PENSA_HISTORY_SOURCES.map((source) => {
      const definition = definitions[source]
      return sql`(select ${source}::text as source,${definition.parts} as parts,
      ${definition.project} as project_id,
      encode(sha256(convert_to(to_jsonb(t)::text,'UTF8')),'hex') as row_sha256
      from ${definition.table} where ${definition.where} and ${filter(source, definition)}
      order by ${definition.parts} collate "C" ${limit === undefined ? sql`` : sql`limit ${limit}`})`
    }),
    sql` union all `,
  )
}
interface Row extends Record<string, unknown> {
  source: string
  parts: string[]
  project_id: string | null
  project_present: boolean | null
  row_sha256: string
}
function read(tx: Reader, query: SQL) {
  return tx.execute<Row>(sql`with selected as materialized (${query})
    select s.*,case when s.project_id is null then null else exists(
      select 1 from ${pensaProjects} p where p.id=s.project_id) end as project_present
    from selected s order by ${keyOrder}`)
}
function parse(row: Row): PensaHistoryItem {
  const key = PensaHistoryKeySchema.parse({ source: row.source, parts: row.parts }),
    source = key.source,
    relation = ['reservations', 'daily', 'providerUsage'].includes(source)
      ? 'financial_reference'
      : source === 'cleanup'
        ? 'cleanup_reference'
        : source === 'narrations' && row.project_id === null
          ? 'shared_unresolved'
          : 'project'
  return PensaHistoryItemSchema.parse({
    key,
    projectId: row.project_id,
    projectPresent: row.project_present,
    relation,
    rowSha256: row.row_sha256,
  })
}

/** One statement/snapshot. Caller supplies current administrative authority and its SQL budget. */
export async function readPensaHistorySource(
  tx: Reader,
  query: Pick<CapturePensaHistory, 'after' | 'limit'>,
) {
  const after = query.after === null ? null : PensaHistoryKeySchema.parse(query.after)
  if (!Number.isInteger(query.limit) || query.limit < 1 || query.limit > 200)
    throw new Error('Limite de captura Pensa inválido.')
  const candidates = rows(
      (source, d) =>
        after
          ? sql`(${source}::text collate "C",(${d.parts}) collate "C") >
    (${after.source}::text collate "C",(${keyParts(after)}) collate "C")`
          : sql`true`,
      query.limit + 1,
    ),
    result = await read(
      tx,
      sql`select * from (${candidates}) candidates order by ${keyOrder} limit ${query.limit + 1}`,
    ),
    all = Array.from(result).map(parse),
    items = all.slice(0, query.limit)
  return { items, nextCursor: all.length > query.limit ? (items.at(-1)?.key ?? null) : null }
}

/** Re-read only accepted capture locators; absence is omission, never a fabricated empty item. */
export async function readPensaHistoryKeys(tx: Reader, input: readonly PensaHistoryKey[]) {
  if (!input.length) return []
  if (input.length > 200) throw new Error('Coorte Pensa além do limite interno.')
  const keys = input.map((value) => PensaHistoryKeySchema.parse(value))
  if (new Set(keys.map(pensaHistoryKeyText)).size !== keys.length)
    throw new Error('Chave de captura Pensa repetida.')
  const result = await read(
    tx,
    rows((source, d) => {
      const selected = keys.filter((key) => key.source === source)
      return selected.length
        ? sql`(${sql.join(
            selected.map((key) => sql`(${d.parts})=${keyParts(key)}`),
            sql` or `,
          )})`
        : sql`false`
    }),
  )
  return Array.from(result).map(parse)
}

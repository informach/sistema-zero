import { sql } from 'drizzle-orm'
import {
  type CreationHistoryKey,
  type CreationHistorySummary,
  CreationHistorySummarySchema,
} from '../../../domain/creations/creation-history'
import { cohort, facts, keyEquals, summaries } from './creation-history-source-sql'
import type { Database } from './db'

type Reader = Pick<Database, 'execute'>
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

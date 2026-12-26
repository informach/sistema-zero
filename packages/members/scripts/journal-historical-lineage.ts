import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { type AppliedMigration, classifyJournal, type JournalEntry } from './journal-state'

const records = [
  {
    id: '0059-original-corrected-watermark',
    kind: 'equivalent_sql',
    file: '0059-original.sql.raw',
    bytes: 807,
    applied: {
      hash: 'f53c45b632b72b800916840432781e6a1ddd6d1af76d5aec5f87fef2ae556519',
      createdAt: 1785800400000,
    },
    anchor: {
      idx: 59,
      tag: '0059_amused_retro_girl',
      when: 1785800400000,
      hash: 'b7f4a685089cd66e744c4a4b447aeef367d083ed815a5e035cb846adc9ad9d4f',
    },
  },
  {
    id: '0091-retired-support-removal',
    kind: 'retired_extra',
    file: '0091-retirada.sql.raw',
    bytes: 681,
    applied: {
      hash: '5cc54dbe3b41a559b3d7674b6ef1064c92c3737717e4f342516fc83f63d387f9',
      createdAt: 1789814273530,
    },
    anchor: {
      idx: 91,
      tag: '0091_mysterious_kate_bishop',
      when: 1789854211951,
      hash: '7125771b2b3caf6b667f882a2e2ea3edc6f809aa07fb96d1de6920586578577e',
    },
  },
  {
    id: '0178-production-molda',
    kind: 'retired_extra',
    file: '0178-molda-production.sql.raw',
    bytes: 146,
    applied: {
      hash: 'cfd7250ab7e06d3e4c365f1034c3d8bd34b7f8f918fa2a7a21e4d4af8ebccdb3',
      createdAt: 1796110731368,
    },
    anchor: {
      idx: 179,
      tag: '0179_molda_block',
      when: 1795953432128,
      hash: '2797d91acce2e1b2f8ad02b0408c2addd4657b59f253080f1002cadabe7aaef1',
    },
  },
] as const

type ArchiveProof = { id: (typeof records)[number]['id']; sha256: string; bytes: number }
export function readHistoricalArchiveProofs(
  directory = join(import.meta.dir, 'journal-history'),
): ArchiveProof[] {
  return records.map((record) => {
    const bytes = readFileSync(join(directory, record.file)),
      sha256 = createHash('sha256').update(bytes).digest('hex')
    if (bytes.byteLength !== record.bytes || sha256 !== record.applied.hash)
      throw new Error('MEMBERS_HISTORICAL_ARCHIVE_INTEGRITY_ERROR')
    return { id: record.id, sha256, bytes: bytes.byteLength }
  })
}

const column = z
  .strictObject({
    tableName: z.string(),
    columnName: z.string(),
    nullable: z.enum(['YES', 'NO']),
    dataType: z.string(),
    maximumLength: z.number().int().nullable(),
    defaultExpression: z.string().nullable(),
  })
  .readonly()
export const HistoricalSchemaFactsSchema = z
  .strictObject({
    lessonStructuresPresent: z.boolean(),
    moldaEnumsPresent: z.boolean().optional(),
    columns: z.array(column).max(3).readonly(),
  })
  .readonly()
export type HistoricalSchemaFacts = z.infer<typeof HistoricalSchemaFactsSchema>

function currentEffectsMatch(facts: HistoricalSchemaFacts) {
  const parsed = HistoricalSchemaFactsSchema.safeParse(facts)
  if (!parsed.success || !parsed.data.lessonStructuresPresent || parsed.data.columns.length !== 2)
    return false
  const revision = parsed.data.columns.filter(
    (row) => row.tableName === 'lesson_blocks' && row.columnName === 'content_revision',
  )
  const notebook = parsed.data.columns.filter(
    (row) => row.tableName === 'lesson_attachments' && row.columnName === 'zappy_student_notebook',
  )
  const r = revision[0],
    n = notebook[0]
  return (
    revision.length === 1 &&
    notebook.length === 1 &&
    r?.nullable === 'NO' &&
    r.dataType === 'character varying' &&
    r.maximumLength === 32 &&
    // Exact canonical expression observed in PostgreSQL16 and staging; parentheses carry structure.
    r.defaultExpression === 'md5(((random())::text || (clock_timestamp())::text))' &&
    n?.nullable === 'NO' &&
    n.dataType === 'boolean' &&
    n.maximumLength === null &&
    n.defaultExpression === 'false'
  )
}

export function reconcileHistoricalJournal(input: {
  entries: readonly (JournalEntry & { hash: string })[]
  applied: readonly AppliedMigration[]
  schema: HistoricalSchemaFacts
  archives: readonly ArchiveProof[]
}) {
  const strict = classifyJournal(input.entries, input.applied)
  const recognized: {
    id: string
    kind: 'equivalent_sql' | 'retired_extra'
    applied: AppliedMigration
  }[] = []
  const rejected: { id: string; reason: string }[] = []
  const coveredTags = new Set<string>()
  for (const record of records) {
    const historical = input.applied.filter((row) => row.hash === record.applied.hash)
    if (historical.length === 0) continue
    const reject = (reason: string) => {
      rejected.push({ id: record.id, reason })
    }
    if (historical.length !== 1 || historical[0]?.createdAt !== record.applied.createdAt) {
      reject('historical_tuple_mismatch')
      continue
    }
    const archives = input.archives.filter((row) => row.id === record.id)
    if (
      archives.length !== 1 ||
      archives[0]?.sha256 !== record.applied.hash ||
      archives[0]?.bytes !== record.bytes
    ) {
      reject('archive_integrity_unavailable')
      continue
    }
    const anchors = input.entries.filter((row) => row.idx === record.anchor.idx)
    const anchor = anchors[0]
    if (
      anchors.length !== 1 ||
      anchor?.tag !== record.anchor.tag ||
      anchor.when !== record.anchor.when ||
      anchor.hash !== record.anchor.hash
    ) {
      reject('current_anchor_changed')
      continue
    }
    if (record.kind === 'retired_extra') {
      const current = input.applied.filter((row) => row.hash === record.anchor.hash)
      if (current.length !== 1 || current[0]?.createdAt !== record.anchor.when) {
        reject('independent_current_application_required')
        continue
      }
    }
    if (
      !currentEffectsMatch(input.schema) ||
      (record.id === '0178-production-molda' && input.schema.moldaEnumsPresent !== true)
    ) {
      reject('current_schema_effects_unavailable')
      continue
    }
    recognized.push({ id: record.id, kind: record.kind, applied: { ...record.applied } })
    if (record.kind === 'equivalent_sql') coveredTags.add(record.anchor.tag)
  }
  const wouldSkip = strict.wouldSkip.filter((row) => !coveredTags.has(row.tag))
  const unknownApplied = strict.unknownApplied.filter(
    (row) =>
      !recognized.some(
        (known) => known.applied.hash === row.hash && known.applied.createdAt === row.createdAt,
      ),
  )
  return {
    ...strict,
    wouldSkip,
    unknownApplied,
    ok: wouldSkip.length === 0 && unknownApplied.length === 0 && rejected.length === 0,
    strict,
    recognized,
    rejected,
  }
}

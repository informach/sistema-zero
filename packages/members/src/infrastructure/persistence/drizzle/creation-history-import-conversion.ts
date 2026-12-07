import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import type { CreationHistoryKey } from '@sistemazero/core/creations/creation-history-key'
import { creationCutValueHash } from '@sistemazero/core/creations/creation-source-cut'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import {
  type CreationStoragePartRef,
  resolveCreationPartKey,
} from '@sistemazero/core/creations/studio-sealed-storage'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import {
  CREATION_HISTORY_IMPORT_CONVERTER,
  CreationHistoryImportBlockedError,
  type CreationHistoryImportCodec,
  type CreationHistoryImportObject,
  type CreationHistoryImportTable,
  creationHistoryObjectEntryHash,
  creationHistoryObjectPlanHash,
} from '../../../domain/creations/creation-history-import'

/**
 * Virada, lote V4: a conversão de UMA chave do histórico V1 para as linhas canônicas, sem banco.
 * As linhas V1 chegam como `to_jsonb(t)` (texto exato do Postgres, com os microssegundos) e o hash
 * da linha. A conversão só decide o que muda: a chave do R2 vira a canônica, o JSON com chaves V1 é
 * reescrito, a reserva em voo não entra. O resto da linha é copiado pelo SQL, coluna a coluna.
 */
export type CreationHistoryV1Source =
  | 'creations'
  | 'inventoryFloors'
  | 'studioHeads'
  | 'studioObjects'
  | 'pintaUnits'
  | 'pintaObjects'
export interface CreationHistoryV1Row {
  source: CreationHistoryV1Source
  row: Record<string, unknown>
  digest: string
}
export interface CreationHistoryImportTarget {
  identity: LearningStorageIdentity
  generationCreatedAt: string
}
export interface CreationHistoryJsonRewrite {
  column: string
  sourceSha256: string
  targetSha256: string
}
/** O que o INSERT ... SELECT troca na linha V1 (o resto é a própria coluna V1). */
export interface CreationHistoryRowConversion {
  table: CreationHistoryImportTable
  source: CreationHistoryV1Source
  rowKey: string
  sourceDigest: string
  /** Colunas trocadas por um valor (texto, número ou JSON; `null` limpa). */
  set: Record<string, unknown>
  inFlight: Record<string, unknown> | null
  rewrites: CreationHistoryJsonRewrite[]
}
export interface CreationHistoryKeyImportPlan {
  key: CreationHistoryKey
  target: CreationHistoryImportTarget
  rows: CreationHistoryRowConversion[]
  objects: CreationHistoryImportObject[]
  conversionPlanHash: string
  objectPlanHash: string
  targetRecordHash: string
}

export const CREATION_HISTORY_V1_TABLES: Record<CreationHistoryV1Source, string> = {
  creations: 'creations',
  inventoryFloors: 'creation_inventory_floors',
  studioHeads: 'studio_sealed_heads',
  studioObjects: 'studio_sealed_objects',
  pintaUnits: 'pinta_causal_units',
  pintaObjects: 'pinta_causal_objects',
}
export const CREATION_HISTORY_CANONICAL_TABLES: Record<
  CreationHistoryV1Source,
  CreationHistoryImportTable
> = {
  creations: 'learning_creations',
  inventoryFloors: 'learning_creation_inventory_floors',
  studioHeads: 'learning_studio_sealed_heads',
  studioObjects: 'learning_studio_sealed_objects',
  pintaUnits: 'learning_pinta_causal_units',
  pintaObjects: 'learning_pinta_causal_objects',
}

/** A reserva em voo da linha V1 (`creations`): nada disto entra no canônico. */
export const CREATION_IN_FLIGHT_COLUMNS = [
  'pending_revision',
  'pending_format_version',
  'pending_unit',
  'pending_binding',
  'pending_attestation',
  'backfill_ticket',
  'pending_inventory_reader',
  'pending_palette_write',
  'pending_studio_seal',
  'pending_bytes',
  'pending_name',
  'pending_kind',
  'pending_item_updated_at',
  'pending_thumb',
  'pending_parts',
  'pending_content_fingerprint',
] as const
/** JSON das linhas V1 que pode guardar chaves do R2 (reescrito pelo mapeador). */
const CREATION_JSON_COLUMNS = ['causal_manifest', 'palette_write_receipt', 'studio_seal_receipt']

const LESSON_TOOLS = new Set(['lesson-studio', 'lesson-pinta', 'lesson-molda'])
const IN_FLIGHT_UNIT_STATES = new Set(['collecting', 'reserved'])

/** Um texto obrigatório da linha V1; a forma errada bloqueia a chave, nunca vira um padrão. */
function text(value: unknown): string {
  if (typeof value !== 'string' || !value)
    throw new CreationHistoryImportBlockedError('source_changed')
  return value
}

/** A chave V1 de UM sujeito vira a canônica pelas funções fixas do core; nunca outra pessoa. */
export function canonicalImportObjectKey(target: CreationHistoryImportTarget, v1Key: string) {
  try {
    const identity = target.identity,
      id = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
      prefix = `creations/${identity.kind === 'adult_account' ? 'adult/' : ''}${id}/`
    if (!v1Key.startsWith(prefix)) throw new Error('fora do sujeito')
    const tool = v1Key.slice(prefix.length).split('/')[0] ?? ''
    return LESSON_TOOLS.has(tool)
      ? canonicalLessonCreationObjectKey(identity, target.generationCreatedAt, v1Key)
      : canonicalCreationObjectKey(identity, v1Key)
  } catch {
    throw new CreationHistoryImportBlockedError('key_unmappable')
  }
}

/** Troca cada texto que é uma chave V1 (`creations/...`) pela canônica; o resto fica igual. */
export function rewriteCreationHistoryKeys(
  target: CreationHistoryImportTarget,
  value: unknown,
): unknown {
  if (typeof value === 'string')
    return value.startsWith('creations/') ? canonicalImportObjectKey(target, value) : value
  if (Array.isArray(value)) return value.map((entry) => rewriteCreationHistoryKeys(target, entry))
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, rewriteCreationHistoryKeys(target, entry)]),
    )
  return value
}

const jsonSha = (value: unknown) => creationCutValueHash('import_json_column', value)

function rewriteColumns(
  target: CreationHistoryImportTarget,
  row: Record<string, unknown>,
  columns: readonly string[],
) {
  const set: Record<string, unknown> = {},
    rewrites: CreationHistoryJsonRewrite[] = []
  for (const column of columns) {
    const before = row[column] ?? null
    if (before === null) continue
    const after = rewriteCreationHistoryKeys(target, before)
    if (JSON.stringify(after) !== JSON.stringify(before)) {
      set[column] = after
      rewrites.push({ column, sourceSha256: jsonSha(before), targetSha256: jsonSha(after) })
    }
  }
  return { set, rewrites }
}

function codecOf(
  tool: string,
  role: 'main' | 'part',
  key: string,
  hasParts: boolean,
): CreationHistoryImportCodec {
  if (tool === 'pinta') return key.includes('/units/') ? 'pinta_causal' : 'pinta_legacy'
  if (tool === 'lesson-pinta') return 'pinta_lesson8'
  if (tool === 'studio' || tool === 'lesson-studio') {
    if (key.includes('/seals/')) return 'studio_sealed'
    return role === 'part' || hasParts ? 'studio_parts' : 'studio_legacy'
  }
  if (tool === 'molda' || tool === 'lesson-molda') return 'molda'
  throw new CreationHistoryImportBlockedError('key_unmappable')
}

/**
 * Os objetos vivos de uma linha `creations`: o principal (`storage_ref`) e as partes da revisão.
 * Só endereços imutáveis (a revisão está na chave); a reserva em voo não entra.
 */
export function creationRowImportObjects(
  target: CreationHistoryImportTarget,
  row: Record<string, unknown>,
): CreationHistoryImportObject[] {
  const storageRef = row.storage_ref
  if (storageRef === null || storageRef === undefined) return []
  const tool = text(row.tool),
    itemId = text(row.item_id),
    userId = text(row.user_id),
    audience = row.audience === 'adult' ? 'adult' : 'kids',
    parts = Array.isArray(row.parts) ? (row.parts as CreationStoragePartRef[]) : []
  const main = text(storageRef)
  if (main.endsWith('.upload.gz')) throw new CreationHistoryImportBlockedError('key_unmappable')
  const sources: { key: string; role: 'main' | 'part' }[] = [{ key: main, role: 'main' }]
  for (const part of parts) {
    let key: string
    try {
      key = resolveCreationPartKey(
        {
          userId,
          tool: tool as Parameters<typeof resolveCreationPartKey>[0]['tool'],
          itemId,
          audience,
        },
        part,
      )
    } catch {
      throw new CreationHistoryImportBlockedError('key_unmappable')
    }
    sources.push({ key, role: 'part' })
  }
  const entries = sources.map((source) => {
    const targetKey = canonicalImportObjectKey(target, source.key),
      codec = codecOf(tool, source.role, source.key, parts.length > 0)
    return { sourceKey: source.key, targetKey, role: source.role, codec }
  })
  const closureHash = creationCutValueHash('import_closure', {
    converter: CREATION_HISTORY_IMPORT_CONVERTER,
    tool,
    itemId,
    revision: row.revision ?? null,
    objects: entries
      .map((entry) => ({
        sourceKey: entry.sourceKey,
        targetKey: entry.targetKey,
        role: entry.role,
      }))
      .sort((a, b) => (a.targetKey < b.targetKey ? -1 : a.targetKey > b.targetKey ? 1 : 0)),
  })
  return entries.map((entry) => ({
    ...entry,
    planHash: creationHistoryObjectEntryHash(entry),
    closureHash,
  }))
}

function inFlightOf(row: Record<string, unknown>): Record<string, unknown> | null {
  const open = CREATION_IN_FLIGHT_COLUMNS.filter(
    (column) => row[column] !== null && row[column] !== undefined,
  )
  if (!open.length) return null
  return {
    columns: open,
    pendingRevision: row.pending_revision ?? null,
    pendingBytes: row.pending_bytes ?? null,
  }
}

function convertRow(
  target: CreationHistoryImportTarget,
  entry: CreationHistoryV1Row,
): CreationHistoryRowConversion {
  const row = entry.row,
    table = CREATION_HISTORY_CANONICAL_TABLES[entry.source],
    base = { table, source: entry.source, sourceDigest: entry.digest }
  switch (entry.source) {
    case 'creations': {
      const { set, rewrites } = rewriteColumns(target, row, CREATION_JSON_COLUMNS)
      const storageRef = row.storage_ref
      return {
        ...base,
        rowKey: text(row.id),
        set: {
          ...set,
          storage_ref:
            storageRef === null || storageRef === undefined
              ? null
              : canonicalImportObjectKey(target, text(storageRef)),
          ...Object.fromEntries(CREATION_IN_FLIGHT_COLUMNS.map((column) => [column, null])),
        },
        inFlight: inFlightOf(row),
        rewrites,
      }
    }
    case 'inventoryFloors':
      return { ...base, rowKey: text(row.tool), set: {}, inFlight: null, rewrites: [] }
    case 'studioHeads':
      return { ...base, rowKey: text(row.item_id), set: {}, inFlight: null, rewrites: [] }
    case 'studioObjects':
    case 'pintaObjects':
      return {
        ...base,
        rowKey: text(row.id),
        set: { object_key: canonicalImportObjectKey(target, text(row.object_key)) },
        inFlight: null,
        rewrites: [],
      }
    case 'pintaUnits': {
      const state = text(row.state),
        { set, rewrites } = rewriteColumns(target, row, ['result'])
      const inFlight = IN_FLIGHT_UNIT_STATES.has(state) ? { state } : null
      return {
        ...base,
        rowKey: text(row.op_id),
        set: inFlight ? { ...set, state: 'expired', intent: null, pages: null } : set,
        inFlight,
        rewrites,
      }
    }
  }
}

const ORDER: Record<CreationHistoryV1Source, number> = {
  inventoryFloors: 0,
  studioHeads: 1,
  creations: 2,
  studioObjects: 3,
  pintaUnits: 4,
  pintaObjects: 5,
}

/** O plano inteiro de uma chave, com os três hashes que a admissão e o commit conferem. */
export function planCreationHistoryKeyImport(input: {
  key: CreationHistoryKey
  target: CreationHistoryImportTarget
  rows: readonly CreationHistoryV1Row[]
}): CreationHistoryKeyImportPlan {
  const rows = [...input.rows]
    .map((entry) => convertRow(input.target, entry))
    .sort(
      (a, b) =>
        ORDER[a.source] - ORDER[b.source] ||
        (a.rowKey < b.rowKey ? -1 : a.rowKey > b.rowKey ? 1 : 0),
    )
  const objects = input.rows
    .filter((entry) => entry.source === 'creations')
    .flatMap((entry) => creationRowImportObjects(input.target, entry.row))
  const conversionPlanHash = creationCutValueHash('import_conversion_plan', {
    converter: CREATION_HISTORY_IMPORT_CONVERTER,
    key: input.key,
    target: input.target,
    rows: rows.map((row) => ({
      table: row.table,
      rowKey: row.rowKey,
      sourceDigest: row.sourceDigest,
    })),
  })
  const targetRecordHash = creationCutValueHash('import_target_record', {
    converter: CREATION_HISTORY_IMPORT_CONVERTER,
    rows: rows.map((row) => ({
      table: row.table,
      rowKey: row.rowKey,
      sourceDigest: row.sourceDigest,
      set: row.set,
      inFlight: row.inFlight !== null,
    })),
  })
  return {
    key: input.key,
    target: input.target,
    rows,
    objects,
    conversionPlanHash,
    objectPlanHash: creationHistoryObjectPlanHash(objects),
    targetRecordHash,
  }
}

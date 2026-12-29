import { creationPartStorageKey, creationStorageKey } from '@sistemazero/core/creations'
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
/**
 * Revisão do lote V4: nenhuma coluna JSON copiada guarda chave do R2 (o manifesto causal tem ids e o
 * nome do desenho; os recibos da paleta e do Estúdio selado e o resultado da unidade têm nonces e
 * hashes). Elas são copiadas como estão: reescrever todo texto que começa com `creations/` podia
 * mudar um nome escrito pela criança. Só o que está em voo (que tem chaves) é zerado.
 */
const LESSON_TOOLS = new Set(['lesson-studio', 'lesson-pinta', 'lesson-molda', 'lesson-pensa'])
const IN_FLIGHT_UNIT_STATES = new Set(['collecting', 'reserved'])

/** Um texto obrigatório da linha V1; a forma errada bloqueia a chave, nunca vira um padrão. */
function text(value: unknown): string {
  if (typeof value !== 'string' || !value)
    throw new CreationHistoryImportBlockedError('source_changed')
  return value
}

/**
 * A ferramenta de uma chave V1 de origem, pela forma da própria chave: `creations/adult/<id>/<tool>/`
 * ou `creations/<id>/<tool>/`. Lote V7a2: o jogo do Pensa do adulto fora do lugar tem a forma Kids
 * (`creations/<conta>/studio/...`) com o sujeito adulto, então a ferramenta nunca sai do tipo do
 * sujeito (antes, a pré-cópia lia o nome do jogo como ferramenta e o banco recusava o enum).
 */
export function creationHistoryImportSourceTool(sourceKey: string): string {
  const parts = sourceKey.split('/')
  return (parts[1] === 'adult' ? parts[3] : parts[2]) ?? ''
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

/**
 * Virada, lote V7a2 (portão 7 da V7b): o jogo do Pensa do ADULTO fora do lugar. Antes da correção
 * do lote V6b (`pensaGameObjectKeys`), a restauração do Pensa do adulto no V1 gravava o arquivo
 * principal e as partes em `creations/<conta>/studio/<jogo>/...` em vez de
 * `creations/adult/<conta>/studio/<jogo>/...`, e publicava a linha com esse `storage_ref` (todas
 * as partes na revisão da própria linha). A régua de sempre recusaria a chave (`key_unmappable`).
 *
 * Só esta forma, exata, ganha o mapeamento: a linha do adulto (`audience='adult'`, a mesma conta
 * do sujeito), o Estúdio, o item do jogo do Pensa (`pensa-<projeto sem hífens>`, o `pensaGameId`),
 * o `storage_ref` igual à chave Kids da própria revisão e toda parte `{hash, bytes, rev}` nessa
 * revisão. A origem dos bytes é a chave fora do lugar; o destino é a chave canônica de sempre do
 * adulto, pelas mesmas funções do core (a chave V1 que devia ter sido). O nome do mapeamento entra
 * no fecho do plano. Qualquer outra forma segue `key_unmappable`.
 */
export const CREATION_HISTORY_PENSA_ADULT_MISPLACED = 'pensa-adult-misplaced-v1'
const PENSA_GAME_ITEM = /^pensa-[0-9a-f]{32}$/

export interface MisplacedPensaAdultGame {
  accountId: string
  itemId: string
  revision: number
  parts: { hash: string; bytes: number; rev: number }[]
}

export function misplacedPensaAdultGame(
  target: CreationHistoryImportTarget,
  row: Record<string, unknown>,
): MisplacedPensaAdultGame | null {
  const { audience, tool, item_id: itemId, user_id: userId, revision } = row
  if (audience !== 'adult' || tool !== 'studio') return null
  if (typeof itemId !== 'string' || !PENSA_GAME_ITEM.test(itemId)) return null
  if (typeof userId !== 'string' || typeof row.storage_ref !== 'string') return null
  if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 1) return null
  if (target.identity.kind !== 'adult_account' || target.identity.accountId !== userId) return null
  if (row.studio_seal_receipt !== null && row.studio_seal_receipt !== undefined) return null
  if (row.storage_ref !== creationStorageKey(userId, 'studio', itemId, revision)) return null
  const raw = row.parts === null || row.parts === undefined ? [] : row.parts
  if (!Array.isArray(raw)) return null
  const parts: MisplacedPensaAdultGame['parts'] = []
  for (const part of raw) {
    if (!part || typeof part !== 'object') return null
    const { hash, bytes, rev, ...rest } = part as Record<string, unknown>
    if (Object.keys(rest).length || typeof hash !== 'string' || typeof bytes !== 'number')
      return null
    if (typeof rev !== 'number' || rev !== revision) return null
    parts.push({ hash, bytes, rev })
  }
  return { accountId: userId, itemId, revision, parts }
}

/** A chave canônica do principal da linha: a fora do lugar do Pensa adulto, ou a régua de sempre. */
function importedMainKey(target: CreationHistoryImportTarget, row: Record<string, unknown>) {
  const misplaced = misplacedPensaAdultGame(target, row)
  return misplaced
    ? canonicalImportObjectKey(
        target,
        creationStorageKey(
          misplaced.accountId,
          'studio',
          misplaced.itemId,
          misplaced.revision,
          'adult',
        ),
      )
    : canonicalImportObjectKey(target, text(row.storage_ref))
}

/**
 * Os objetos de um rascunho da aula importado, como a fila `learning_lesson_creation_objects`
 * os registra: o principal na revisão da linha e cada parte na revisão em que subiu. Fora da aula
 * (ou sem arquivo), nada.
 */
export function lessonCreationImportObjects(
  target: CreationHistoryImportTarget,
  row: Record<string, unknown>,
): { objectKey: string; role: 'main' | 'part'; revision: number }[] {
  const tool = text(row.tool),
    storageRef = row.storage_ref
  if (!LESSON_TOOLS.has(tool) || storageRef === null || storageRef === undefined) return []
  const revision = typeof row.revision === 'number' ? row.revision : 0,
    parts = Array.isArray(row.parts) ? (row.parts as CreationStoragePartRef[]) : [],
    locator = {
      userId: text(row.user_id),
      tool: tool as Parameters<typeof resolveCreationPartKey>[0]['tool'],
      itemId: text(row.item_id),
      audience: row.audience === 'adult' ? ('adult' as const) : ('kids' as const),
    }
  return [
    { objectKey: canonicalImportObjectKey(target, text(storageRef)), role: 'main', revision },
    ...parts.map((part) => {
      if (!('rev' in part)) throw new CreationHistoryImportBlockedError('key_unmappable')
      return {
        objectKey: canonicalImportObjectKey(target, resolveCreationPartKey(locator, part)),
        role: 'part' as const,
        revision: part.rev,
      }
    }),
  ]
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
  if (tool === 'sonora') return 'sonora'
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
  const facts = rowObjectFacts(row, parts)
  // Lote V7a2: o jogo do Pensa do adulto fora do lugar lê os bytes da chave fora do lugar e vai para
  // a chave canônica de sempre (`mapped`, a chave V1 que devia ter sido).
  const misplaced = misplacedPensaAdultGame(target, row)
  const sources: {
    key: string
    mapped: string
    role: 'main' | 'part'
    expectedBytes: number | null
    expectedGzipSha256: string | null
  }[] = [
    {
      key: main,
      mapped: misplaced
        ? creationStorageKey(userId, 'studio', itemId, misplaced.revision, 'adult')
        : main,
      role: 'main',
      ...facts.main,
    },
  ]
  for (const part of parts) {
    let key: string, mapped: string
    try {
      if (misplaced && 'rev' in part) {
        key = creationPartStorageKey(userId, 'studio', itemId, part.hash, part.rev)
        mapped = creationPartStorageKey(userId, 'studio', itemId, part.hash, part.rev, 'adult')
      } else {
        key = resolveCreationPartKey(
          {
            userId,
            tool: tool as Parameters<typeof resolveCreationPartKey>[0]['tool'],
            itemId,
            audience,
          },
          part,
        )
        mapped = key
      }
    } catch {
      throw new CreationHistoryImportBlockedError('key_unmappable')
    }
    sources.push({
      key,
      mapped,
      role: 'part',
      expectedBytes: positive(part.bytes),
      expectedGzipSha256: 'gzipSha256' in part ? part.gzipSha256 : null,
    })
  }
  const rowId = text(row.id),
    revision = typeof row.revision === 'number' ? row.revision : 0
  const entries = sources.map((source) => {
    const targetKey = canonicalImportObjectKey(target, source.mapped),
      codec = codecOf(tool, source.role, source.key, parts.length > 0)
    return {
      sourceKey: source.key,
      targetKey,
      role: source.role,
      codec,
      rowId,
      revision,
      expectedBytes: source.expectedBytes,
      expectedGzipSha256: source.expectedGzipSha256,
    }
  })
  const closureHash = creationCutValueHash('import_closure', {
    converter: CREATION_HISTORY_IMPORT_CONVERTER,
    // Só na forma fora do lugar: o resto dos fechos segue byte a byte igual.
    ...(misplaced ? { mapping: CREATION_HISTORY_PENSA_ADULT_MISPLACED } : {}),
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

const positive = (value: unknown) =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null
const sha = (value: unknown) =>
  typeof value === 'string' && /^[0-9a-f]{64}$/.test(value) ? value : null

/**
 * Os fatos da linha V1 que o recibo do objeto principal tem de bater: o tamanho (os bytes da linha
 * menos os das partes) e, quando a linha guarda, o hash do gzip (o recibo do Estúdio selado, ou a
 * prova da paleta da mesma revisão).
 */
function rowObjectFacts(row: Record<string, unknown>, parts: readonly CreationStoragePartRef[]) {
  const total = positive(row.bytes),
    partBytes = parts.reduce((sum, part) => sum + (positive(part.bytes) ?? 0), 0)
  let expectedBytes = total !== null && total > partBytes ? total - partBytes : null,
    expectedGzipSha256: string | null = null
  const seal = row.studio_seal_receipt as Record<string, unknown> | null | undefined
  if (seal && typeof seal === 'object') {
    expectedGzipSha256 = sha(seal.gzipSha256)
    expectedBytes = positive(seal.manifestBytes) ?? expectedBytes
  }
  const palette = row.palette_write_receipt as Record<string, unknown> | null | undefined
  const ticket = palette?.ticket as Record<string, unknown> | undefined
  if (ticket && ticket.revision === row.revision) {
    expectedGzipSha256 = sha(palette?.sha256) ?? expectedGzipSha256
    expectedBytes = positive(ticket.bytes) ?? expectedBytes
  }
  return { main: { expectedBytes, expectedGzipSha256 } }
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
      const storageRef = row.storage_ref
      return {
        ...base,
        rowKey: text(row.id),
        set: {
          storage_ref:
            storageRef === null || storageRef === undefined ? null : importedMainKey(target, row),
          ...Object.fromEntries(CREATION_IN_FLIGHT_COLUMNS.map((column) => [column, null])),
        },
        inFlight: inFlightOf(row),
        rewrites: [],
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
      const state = text(row.state)
      const inFlight = IN_FLIGHT_UNIT_STATES.has(state) ? { state } : null
      return {
        ...base,
        rowKey: text(row.op_id),
        set: inFlight ? { state: 'expired', intent: null, pages: null } : {},
        inFlight,
        rewrites: [],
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

import { Sha256Schema } from '@sistemazero/core/contracts'
import {
  type CreationHistoryObjectMeasurement,
  CreationHistoryObjectMeasurementSchema,
} from '@sistemazero/core/creations/creation-history-import-wire'
import {
  type CreationHistoryKey,
  CreationHistoryKeySchema,
  creationHistoryKeyText,
} from '@sistemazero/core/creations/creation-history-key'
import {
  type CreationCutObjectReceipt,
  CreationCutObjectReceiptSchema,
  creationCutValueHash,
} from '@sistemazero/core/creations/creation-source-cut'
import { DomainError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  canonicalHistoryIdentityRecords,
  type HistoryIdentityRecord,
  type LearningStorageIdentity,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { z } from 'zod'
import { deterministicSourceId } from '../gamification/source-id'

/**
 * Virada, lote V4: o motor de importação do histórico V1 das criações para o armazenamento
 * canônico, no escuro. Nada vivo chama este módulo; nada é ativado; o V1 nunca muda.
 */
export const CREATION_HISTORY_IMPORT_CONVERTER = 'creation-history-import-v1'
/** A referência do atestado das decisões automáticas (só fatos exatos do Auth). */
export const CREATION_HISTORY_AUTO_CLASSIFIER = 'creation-history-auto-classifier-v1'

export type CreationHistoryImportCodec = CreationCutObjectReceipt['codec']
export type CreationHistoryImportRowDisposition = 'imported' | 'adopted'
export const CREATION_HISTORY_IMPORT_TABLES = [
  'learning_creations',
  'learning_creation_inventory_floors',
  'learning_studio_sealed_heads',
  'learning_studio_sealed_objects',
  'learning_pinta_causal_units',
  'learning_pinta_causal_objects',
] as const
export type CreationHistoryImportTable = (typeof CREATION_HISTORY_IMPORT_TABLES)[number]

/** Sujeitos que a importação pula, nesta ordem, cada um com o motivo (só banco). */
export const CREATION_HISTORY_IMPORT_SKIPS = {
  fenced: 'cercado (exclusão do perfil ou conta encerrada)',
  erased: 'apagamento registrado',
  school_origin: 'perfil da escola',
  conflicting_origin: 'origem em conflito no banco',
  same_uuid: 'conta e perfil com o mesmo UUID',
  native_canonical: 'já grava no canônico (linha nativa de família ou adulto)',
  not_anchored: 'sem a origem creations (lote V3)',
} as const
export type CreationHistoryImportSkip = keyof typeof CREATION_HISTORY_IMPORT_SKIPS

/** Por que uma chave não entra agora. Nada é inferido para destravar. */
export const CREATION_HISTORY_IMPORT_BLOCKS = {
  subject_skipped: 'sujeito pulado',
  item_not_anchored: 'item do manifesto sem âncora',
  identity_changed: 'os fatos do Auth não conferem mais com a classificação',
  objects_pending: 'arquivos ainda sem recibo medido (rode a pré-cópia)',
  object_mismatch: 'o arquivo medido não confere com a linha V1 (tamanho ou hash)',
  key_unmappable: 'chave V1 fora da régua canônica',
  canonical_conflict: 'linha canônica nativa no mesmo lugar',
  stale_previous_import: 'linha de um corte abortado diferente do V1',
  source_changed: 'o V1 mudou desde a captura',
} as const
export type CreationHistoryImportBlock = keyof typeof CREATION_HISTORY_IMPORT_BLOCKS

export class CreationHistoryImportBlockedError extends DomainError {
  readonly code = 'CREATION_HISTORY_IMPORT_BLOCKED'
  constructor(readonly reason: CreationHistoryImportBlock) {
    super(`A importação desta chave está bloqueada: ${CREATION_HISTORY_IMPORT_BLOCKS[reason]}.`)
  }
}

export class CreationSourceDeactivationRefusedError extends DomainError {
  readonly code = 'CREATION_SOURCE_DEACTIVATION_REFUSED'
}

/** A volta da pausa só vale antes da ativação e com todo corte do freeze abortado. */
export class CreationSourceUnfreezeRefusedError extends DomainError {
  readonly code = 'CREATION_SOURCE_UNFREEZE_REFUSED'
}

export type CreationHistoryRetainReason =
  | 'insufficient_provenance'
  | 'conflicting_namespace'
  | 'orphan'
  | 'missing_current_identity'
export type CreationHistoryAutoDecision =
  | { kind: 'assign'; subject: LearningStorageIdentity }
  | { kind: 'retain_review'; reason: CreationHistoryRetainReason }

/**
 * Classificação automática: só fatos exatos do Auth para o UUID físico da chave. A audiência
 * nunca escolhe o tipo do sujeito; ela só confere a compatibilidade depois (o CHECK canônico exige
 * `adult` para a conta e `kids` para o perfil). Qualquer dúvida fica em revisão, com o motivo.
 * Perfis arquivados entram (decisão de 06/12); a conta precisa estar ativa e sem remoção marcada.
 */
export function classifyCreationHistoryKeyFromFacts(input: {
  key: CreationHistoryKey
  origins: readonly string[]
  originCount: number
  facts: HistoryIdentityRecord
}): CreationHistoryAutoDecision {
  const { key, facts } = input
  if (facts.id !== key.userId) return { kind: 'retain_review', reason: 'insufficient_provenance' }
  if (input.originCount > input.origins.length)
    return { kind: 'retain_review', reason: 'conflicting_namespace' }
  if (!facts.account && !facts.profile) return { kind: 'retain_review', reason: 'orphan' }
  if (facts.account && facts.profile)
    return { kind: 'retain_review', reason: 'conflicting_namespace' }
  if (facts.account) {
    if (facts.account.status !== 'active' || facts.account.removalMarked)
      return { kind: 'retain_review', reason: 'missing_current_identity' }
    if (
      key.physicalAudience !== 'adult' ||
      input.origins.some((origin) => origin !== facts.account?.id)
    )
      return { kind: 'retain_review', reason: 'conflicting_namespace' }
    return { kind: 'assign', subject: { kind: 'adult_account', accountId: facts.account.id } }
  }
  const profile = facts.profile
  if (!profile) return { kind: 'retain_review', reason: 'orphan' }
  const creator = profile.recordCreatorAccountId
  if (
    key.physicalAudience !== 'kids' ||
    input.origins.some((origin) => origin !== creator) ||
    (facts.creation && facts.creation.creatorAccountId !== creator)
  )
    return { kind: 'retain_review', reason: 'conflicting_namespace' }
  return {
    kind: 'assign',
    subject: { kind: 'learner_profile', profileId: profile.id, creatorAccountSnapshotId: creator },
  }
}

/** O atestado é o próprio classificador: a regra, a chave, os fatos e a decisão, com hash. */
export function creationHistoryAutoAttestation(input: {
  key: CreationHistoryKey
  facts: HistoryIdentityRecord
  decision: CreationHistoryAutoDecision
}) {
  return {
    kind: 'operator_attestation' as const,
    reference: CREATION_HISTORY_AUTO_CLASSIFIER,
    sha256: creationCutValueHash('auto_classification', {
      rule: CREATION_HISTORY_AUTO_CLASSIFIER,
      key: creationHistoryKeyText(CreationHistoryKeySchema.parse(input.key)),
      factsSha256: sha256Hex(canonicalHistoryIdentityRecords([input.facts])),
      decision: input.decision,
    }),
  }
}

/** Sorteado uma vez para este lote. Mudar trocaria os nonces de uma rodada em andamento. */
const NONCE_NAMESPACE = '8e3b5f1a-2c47-4d9e-b6a1-7f0c2e9d4b53'
/** Nonce determinístico por (rodada, passo, partes): repetir a rodada repete a operação (replay). */
export function creationHistoryImportNonce(run: string, step: string, ...parts: string[]) {
  return deterministicSourceId(
    NONCE_NAMESPACE,
    [IdentityUuidSchema.parse(run), step, ...parts].join(':'),
  )
}

const codecs = [
  'pinta_legacy',
  'pinta_lesson8',
  'pinta_causal',
  'studio_legacy',
  'studio_parts',
  'studio_sealed',
  'molda',
  'sonora',
] as const
/** Um objeto do plano de bytes: a chave V1, a canônica, o papel, o codec esperado e os hashes. */
export const CreationHistoryImportObjectSchema = z.strictObject({
  sourceKey: z.string().min(1).max(1024),
  targetKey: z.string().min(1).max(1024),
  role: z.enum(['main', 'part']),
  codec: z.enum(codecs),
  /** A linha V1 que referencia o objeto: uma chave reaproveitada ganha outro plano. */
  rowId: IdentityUuidSchema,
  revision: z.number().int().min(0),
  /** Os fatos da linha V1 que o recibo medido tem de bater (quando a linha os guarda). */
  expectedBytes: z.number().int().min(1).nullable(),
  expectedGzipSha256: Sha256Schema.nullable(),
  planHash: Sha256Schema,
  closureHash: Sha256Schema,
})
export type CreationHistoryImportObject = z.infer<typeof CreationHistoryImportObjectSchema>

export function creationHistoryObjectEntryHash(
  input: Omit<CreationHistoryImportObject, 'planHash' | 'closureHash'>,
) {
  return creationCutValueHash('import_object', {
    converter: CREATION_HISTORY_IMPORT_CONVERTER,
    sourceKey: input.sourceKey,
    targetKey: input.targetKey,
    role: input.role,
    codec: input.codec,
    rowId: input.rowId,
    revision: input.revision,
    expectedBytes: input.expectedBytes,
    expectedGzipSha256: input.expectedGzipSha256,
  })
}

/** O recibo medido confere com os fatos da linha V1 (tamanho e, quando há, o hash do gzip). */
export function creationHistoryReceiptMatchesRow(
  entry: CreationHistoryImportObject,
  receipt: CreationCutObjectReceipt,
) {
  return (
    (entry.expectedBytes === null || receipt.sourceBytes === entry.expectedBytes) &&
    (entry.expectedGzipSha256 === null || receipt.sourceGzipSha256 === entry.expectedGzipSha256)
  )
}
export function creationHistoryObjectPlanHash(objects: readonly CreationHistoryImportObject[]) {
  return creationCutValueHash(
    'import_object_plan',
    [...objects]
      .sort((a, b) => (a.targetKey < b.targetKey ? -1 : a.targetKey > b.targetKey ? 1 : 0))
      .map((entry) => ({
        targetKey: entry.targetKey,
        planHash: entry.planHash,
        closureHash: entry.closureHash,
      })),
  )
}

/** O que o trabalhador do member-shell mede (o contrato privado fica no core). */
export {
  type CreationHistoryObjectMeasurement,
  CreationHistoryObjectMeasurementSchema,
} from '@sistemazero/core/creations/creation-history-import-wire'

export class CreationHistoryObjectMismatchError extends DomainError {
  readonly code = 'CREATION_HISTORY_OBJECT_MISMATCH'
  constructor() {
    super('A cópia não é idêntica ao arquivo de origem. Nada foi registrado.')
  }
}

/** Recibo só para bytes idênticos: o mesmo gzip, o mesmo JSON e o mesmo tamanho dos dois lados. */
export function creationHistoryReceiptFromMeasurement(
  entry: Pick<
    CreationHistoryImportObject,
    'sourceKey' | 'targetKey' | 'codec' | 'planHash' | 'closureHash'
  >,
  input: CreationHistoryObjectMeasurement,
  measuredAt: string,
): CreationCutObjectReceipt {
  const measurement = CreationHistoryObjectMeasurementSchema.parse(input)
  if (
    measurement.sourceGzipSha256 !== measurement.targetGzipSha256 ||
    measurement.sourceJsonSha256 !== measurement.targetJsonSha256 ||
    measurement.sourceBytes !== measurement.targetBytes
  )
    throw new CreationHistoryObjectMismatchError()
  return CreationCutObjectReceiptSchema.parse({
    sourceKeyHash: sha256Hex(entry.sourceKey),
    targetKeyHash: sha256Hex(entry.targetKey),
    ...measurement,
    codec: entry.codec,
    conversionPlanHash: entry.planHash,
    closureHash: entry.closureHash,
    measuredAt,
  })
}

export const creationHistoryReceiptHash = (receipt: CreationCutObjectReceipt) =>
  creationCutValueHash('object_receipt', CreationCutObjectReceiptSchema.parse(receipt))

/** A raiz dos recibos de uma admissão, na ordem da chave de destino. */
export function creationHistoryReceiptsRoot(receipts: readonly CreationCutObjectReceipt[]) {
  return creationCutValueHash(
    'object_receipts_root',
    [...receipts]
      .map(creationHistoryReceiptHash)
      .sort()
      .map((hash) => hash),
  )
}

/** A virada nunca retira o V1: o plano de retirada é sempre vazio. */
export const CREATION_HISTORY_RETIREMENT_PLAN_HASH = creationCutValueHash(
  'import_retirement_plan',
  { converter: CREATION_HISTORY_IMPORT_CONVERTER, retire: [] },
)

export const CreationSourceUnfreezeSchema = z.strictObject({
  id: IdentityUuidSchema,
  action: z.literal('unfreeze'),
  freezeOperationId: IdentityUuidSchema,
  /**
   * A volta forçada, confirmada pelo operador depois da prévia: apaga também as linhas importadas
   * que mudaram depois da importação. Vale só para o mesmo conjunto mudado (o hash da prévia).
   */
  force: z.strictObject({ changedHash: Sha256Schema }).optional(),
})
export type CreationSourceUnfreeze = z.infer<typeof CreationSourceUnfreezeSchema>
export interface CreationSourceUnfreezeRecord {
  version: 'creation-source-unfreeze-v1'
  command: CreationSourceUnfreeze
  actorId: string
  actorSessionId: string
  abortedCuts: string[]
  /** As linhas canônicas que os cortes abortados importaram e a volta apagou, por tabela. */
  purged: Record<string, number>
  /** O hash das linhas apagadas (tabela, chave da linha e hash da linha). */
  purgedHash: string
  /** A volta forçada: as linhas mudadas que ela apagou, por tabela, e o hash delas. */
  forced: { changed: Record<string, number>; changedHash: string } | null
  createdAt: string
}
export const creationSourceUnfreezeRecordHash = (record: CreationSourceUnfreezeRecord) =>
  creationCutValueHash('source_unfreeze_record', record)

/**
 * Virada, lote V7a: a prova SQL da desativação, na transação dela, sob a trava exclusiva da fonte.
 * Nenhuma escrita nativa desde a ativação: as linhas nativas de família e adulto iguais à linha de
 * base da ativação, nenhuma intenção nativa nova, toda linha importada igual ao livro e nenhuma
 * sumida (a apagada por um apagamento legítimo conta à parte).
 */
export interface CreationSourceDeactivationProof {
  /** As linhas e intenções nativas de agora (sem os sujeitos fechados agora) e a linha de base. */
  nativeRows: number
  nativeIntents: number
  baselineRows: number
  baselineIntents: number
  /** Os sujeitos não fechados cuja impressão nativa mudou desde a ativação (ou apareceram). */
  changedSubjects: number
  importedRows: number
  importedRowsChanged: number
  importedRowsMissing: number
  erasedDuringFreeze: number
  zeroNativeWrites: boolean
}
export interface CreationSourceDeactivationRecord {
  version: 'creation-source-deactivation-v1'
  command: { id: string; activationOperationId: string; cutId: string }
  actorId: string
  actorSessionId: string
  freezeOperationId: string
  proof: CreationSourceDeactivationProof
  createdAt: string
}
export const creationSourceDeactivationRecordHash = (record: CreationSourceDeactivationRecord) =>
  creationCutValueHash('source_deactivation_record', record)

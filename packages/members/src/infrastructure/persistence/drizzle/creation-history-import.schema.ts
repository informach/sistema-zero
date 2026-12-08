import type { CreationCutObjectReceipt } from '@sistemazero/core/creations/creation-source-cut'
import type { LearningSubject } from '@sistemazero/core/learning-identity'
import { sql } from 'drizzle-orm'
import {
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import type {
  CreationHistoryImportCodec,
  CreationHistoryImportRowDisposition,
  CreationHistoryImportTable,
  CreationSourceDeactivationRecord,
  CreationSourceUnfreezeRecord,
} from '../../../domain/creations/creation-history-import'
import { creationSourceOperations } from './creation-history.schema'
import { creationSourceCutOperations, creationSourceCuts } from './creation-source-cut.schema'
import { creationToolEnum } from './creation-tool.schema'

const members = pgSchema('members')
const hash = (name: string) => varchar(name, { length: 64 })
const instant = (name: string) =>
  timestamp(name, { withTimezone: true, precision: 6, mode: 'string' })

/**
 * Virada, lote V4: a pré-cópia dos bytes com o legado ainda vivo. As revisões V1 são imutáveis
 * (a chave tem a revisão), então o objeto copiado antes do freeze continua igual depois dele.
 * Só planeja e guarda o recibo medido; nunca autoriza uma linha canônica nem retira o V1.
 */
export const creationHistoryPrecopies = members.table(
  'creation_history_precopies',
  {
    sourceKeyHash: hash('source_key_hash').notNull(),
    targetKeyHash: hash('target_key_hash').notNull(),
    sourceStorageKey: text('source_storage_key').notNull(),
    targetStorageKey: text('target_storage_key').notNull(),
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id').notNull(),
    tool: creationToolEnum('tool').notNull(),
    role: text('role').$type<'main' | 'part'>().notNull(),
    codec: text('codec').$type<CreationHistoryImportCodec>().notNull(),
    planHash: hash('plan_hash').notNull(),
    closureHash: hash('closure_hash').notNull(),
    operationId: uuid('operation_id').notNull(),
    plannedBy: uuid('planned_by').notNull(),
    plannedAt: instant('planned_at').notNull(),
    state: text('state').$type<'planned' | 'measured'>().notNull(),
    receipt: jsonb('receipt').$type<CreationCutObjectReceipt>(),
    receiptHash: hash('receipt_hash'),
    measuredAt: instant('measured_at'),
  },
  (t) => [
    // O plano leva a linha V1 (id e revisão): uma chave reaproveitada depois da compactação ganha
    // uma entrada nova, nunca sobrescreve o recibo da antiga.
    primaryKey({
      name: 'creation_history_precopies_pk',
      columns: [t.sourceKeyHash, t.targetKeyHash, t.planHash],
    }),
    unique('creation_history_precopies_target_plan_uq').on(t.targetStorageKey, t.planHash),
    index('creation_history_precopies_state_idx').on(t.state, t.subjectKind, t.subjectId),
    check(
      'creation_history_precopies_state_check',
      sql`(${t.role} in ('main','part') and ${t.subjectKind} in ('adult_account','learner_profile') and ((${t.state}='planned' and ${t.receipt} is null and ${t.receiptHash} is null and ${t.measuredAt} is null) or (${t.state}='measured' and jsonb_typeof(${t.receipt})='object' and ${t.receiptHash} ~ '^[0-9a-f]{64}$' and ${t.measuredAt} is not null))) is true`,
    ),
    check(
      'creation_history_precopies_keys_check',
      sql`(${t.sourceStorageKey} like 'creations/%' and (${t.targetStorageKey} like 'subject-creations/v1/%' or ${t.targetStorageKey} like 'subject-lesson-creations/v1/%') and length(${t.targetStorageKey})<=1024 and ${t.sourceKeyHash}=encode(sha256(convert_to(${t.sourceStorageKey},'UTF8')),'hex') and ${t.targetKeyHash}=encode(sha256(convert_to(${t.targetStorageKey},'UTF8')),'hex') and ${t.planHash} ~ '^[0-9a-f]{64}$' and ${t.closureHash} ~ '^[0-9a-f]{64}$' and (${t.receipt} is null or (${t.receipt}->>'sourceKeyHash'=${t.sourceKeyHash} and ${t.receipt}->>'targetKeyHash'=${t.targetKeyHash} and ${t.receipt}->>'conversionPlanHash'=${t.planHash} and ${t.receipt}->>'closureHash'=${t.closureHash}))) is true`,
    ),
  ],
)

/**
 * O livro das linhas importadas: uma por linha canônica escrita (ou adotada) por um commit da
 * importação, com o hash da linha V1 de origem, o da linha canônica e a versão do conversor.
 * É o que a proveniência `history_import` aponta e o que prova "nenhuma escrita nativa".
 */
export const creationHistoryImportRows = members.table(
  'creation_history_import_rows',
  {
    commitId: uuid('commit_id').notNull(),
    commitKind: text('commit_kind').$type<'import_commit'>().notNull(),
    admissionId: uuid('admission_id').notNull(),
    admissionKind: text('admission_kind').$type<'import_admission'>().notNull(),
    cutId: uuid('cut_id').notNull(),
    targetTable: text('target_table').$type<CreationHistoryImportTable>().notNull(),
    rowKey: text('row_key').notNull(),
    sourceDigest: hash('source_digest').notNull(),
    targetDigest: hash('target_digest').notNull(),
    disposition: text('disposition').$type<CreationHistoryImportRowDisposition>().notNull(),
    inFlight: jsonb('in_flight').$type<Record<string, unknown>>(),
    rewrites: jsonb('rewrites')
      .$type<{ column: string; sourceSha256: string; targetSha256: string }[]>()
      .notNull(),
    converterVersion: text('converter_version').notNull(),
    /**
     * A projeção fixa dos dois hashes (`creation-history-import-digest.ts`): as colunas que
     * existiam na importação. Uma coluna acrescentada depois não muda o hash da linha.
     */
    digestVersion: integer('digest_version').notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (t) => [
    primaryKey({
      name: 'creation_history_import_rows_pk',
      columns: [t.commitId, t.targetTable, t.rowKey],
    }),
    index('creation_history_import_rows_admission_idx').on(t.admissionId),
    foreignKey({
      name: 'creation_history_import_rows_commit_fk',
      columns: [t.commitId, t.commitKind, t.cutId],
      foreignColumns: [
        creationSourceCutOperations.id,
        creationSourceCutOperations.kind,
        creationSourceCutOperations.cutId,
      ],
    }),
    foreignKey({
      name: 'creation_history_import_rows_admission_fk',
      columns: [t.admissionId, t.admissionKind, t.cutId],
      foreignColumns: [
        creationSourceCutOperations.id,
        creationSourceCutOperations.kind,
        creationSourceCutOperations.cutId,
      ],
    }),
    check(
      'creation_history_import_rows_check',
      sql`(${t.commitKind}='import_commit' and ${t.admissionKind}='import_admission' and ${t.targetTable} in ('learning_creations','learning_creation_inventory_floors','learning_studio_sealed_heads','learning_studio_sealed_objects','learning_pinta_causal_units','learning_pinta_causal_objects') and ${t.disposition} in ('imported','adopted') and length(${t.rowKey}) between 1 and 300 and ${t.sourceDigest} ~ '^[0-9a-f]{64}$' and ${t.targetDigest} ~ '^[0-9a-f]{64}$' and jsonb_typeof(${t.rewrites})='array' and (${t.inFlight} is null or jsonb_typeof(${t.inFlight})='object') and length(${t.converterVersion}) between 1 and 64 and ${t.digestVersion} >= 1) is true`,
    ),
  ],
)

/**
 * A volta da pausa antes da ativação: um registro por freeze, só com todo corte dele abortado.
 * O CHECK das operações da fonte segue `frozen/1`; a volta tem o próprio livro.
 */
export const creationSourceUnfreezes = members.table(
  'creation_source_unfreezes',
  {
    id: uuid('id').primaryKey(),
    freezeOperationId: uuid('freeze_operation_id').notNull(),
    freezeMode: text('freeze_mode').$type<'frozen'>().notNull(),
    freezeVersion: integer('freeze_version').notNull(),
    actorId: uuid('actor_id').notNull(),
    actorSessionId: uuid('actor_session_id').notNull(),
    requestHash: hash('request_hash').notNull(),
    record: jsonb('record').$type<CreationSourceUnfreezeRecord>().notNull(),
    recordHash: hash('record_hash').notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (t) => [
    unique('creation_source_unfreezes_freeze_uq').on(t.freezeOperationId),
    foreignKey({
      name: 'creation_source_unfreezes_freeze_fk',
      columns: [t.freezeOperationId, t.freezeMode, t.freezeVersion],
      foreignColumns: [
        creationSourceOperations.id,
        creationSourceOperations.mode,
        creationSourceOperations.version,
      ],
    }),
    check(
      'creation_source_unfreezes_check',
      sql`(${t.freezeMode}='frozen' and ${t.freezeVersion}=1 and jsonb_typeof(${t.record})='object' and ${t.requestHash} ~ '^[0-9a-f]{64}$' and ${t.recordHash} ~ '^[0-9a-f]{64}$') is true`,
    ),
  ],
)

/**
 * Virada, lote V7a: a desativação (canonical de volta para frozen), uma por ativação. Só nasce
 * com a prova SQL de nenhuma escrita nativa desde a ativação; o livro só cresce.
 */
export const creationSourceDeactivations = members.table(
  'creation_source_deactivations',
  {
    id: uuid('id').primaryKey(),
    activationOperationId: uuid('activation_operation_id').notNull(),
    activationMode: text('activation_mode').$type<'canonical'>().notNull(),
    activationVersion: integer('activation_version').notNull(),
    freezeOperationId: uuid('freeze_operation_id').notNull(),
    freezeMode: text('freeze_mode').$type<'frozen'>().notNull(),
    freezeVersion: integer('freeze_version').notNull(),
    cutId: uuid('cut_id').notNull(),
    actorId: uuid('actor_id').notNull(),
    actorSessionId: uuid('actor_session_id').notNull(),
    requestHash: hash('request_hash').notNull(),
    record: jsonb('record').$type<CreationSourceDeactivationRecord>().notNull(),
    recordHash: hash('record_hash').notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (t) => [
    unique('creation_source_deactivations_activation_uq').on(t.activationOperationId),
    foreignKey({
      name: 'creation_source_deactivations_activation_fk',
      columns: [t.activationOperationId, t.activationMode, t.activationVersion],
      foreignColumns: [
        creationSourceOperations.id,
        creationSourceOperations.mode,
        creationSourceOperations.version,
      ],
    }),
    foreignKey({
      name: 'creation_source_deactivations_freeze_fk',
      columns: [t.freezeOperationId, t.freezeMode, t.freezeVersion],
      foreignColumns: [
        creationSourceOperations.id,
        creationSourceOperations.mode,
        creationSourceOperations.version,
      ],
    }),
    foreignKey({
      name: 'creation_source_deactivations_cut_fk',
      columns: [t.cutId],
      foreignColumns: [creationSourceCuts.id],
    }),
    check(
      'creation_source_deactivations_check',
      sql`(${t.activationMode}='canonical' and ${t.activationVersion}=2 and ${t.freezeMode}='frozen' and ${t.freezeVersion}=1 and jsonb_typeof(${t.record})='object' and ${t.requestHash} ~ '^[0-9a-f]{64}$' and ${t.recordHash} ~ '^[0-9a-f]{64}$') is true`,
    ),
  ],
)

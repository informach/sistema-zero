import type {
  CreationCutCommand,
  CreationCutItemSnapshot,
  CreationCutObjectReceipt,
  CreationCutView,
} from '@sistemazero/core/creations/creation-source-cut'
import type { LearningSubject } from '@sistemazero/core/learning-identity'
import { sql } from 'drizzle-orm'
import {
  boolean,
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
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import type {
  CreationCutOperationRecord,
  CreationCutSkipReason,
} from '../../../domain/creations/creation-source-cut'
import {
  creationHistoryDecisions,
  creationHistoryItems,
  creationSourceOperations,
} from './creation-history.schema'
import { creationSubjectGenerations } from './creation-subject-generation.schema'
import { creationToolEnum } from './creation-tool.schema'
import { subjectDomainOrigins } from './subject-domain-origin.schema'

const members = pgSchema('members')
const hash = (name: string) => varchar(name, { length: 64 })
const instant = (name: string) =>
  timestamp(name, { withTimezone: true, precision: 6, mode: 'string' })
const target = () => ({
  targetKind: text('target_kind').$type<LearningSubject['kind']>(),
  targetId: uuid('target_id'),
  targetCreatorAccountSnapshotId: uuid('target_creator_account_snapshot_id'),
  targetAuthCreatedAt: instant('target_auth_created_at'),
  targetGenerationHash: hash('target_generation_hash'),
})

/** Prepared only: sealing a manifest cannot activate the source or certify bytes. */
export const creationSourceCuts = members.table(
  'creation_source_cuts',
  {
    id: uuid('id').primaryKey(),
    freezeOperationId: uuid('freeze_operation_id').notNull(),
    freezeMode: text('freeze_mode').$type<'frozen'>().notNull(),
    freezeVersion: integer('freeze_version').notNull(),
    createdBy: uuid('created_by').notNull(),
    revision: integer('revision').notNull(),
    state: text('state').$type<CreationCutView['state']>().notNull(),
    view: jsonb('view').$type<CreationCutView>().notNull(),
    viewHash: hash('view_hash').notNull(),
    chainHash: hash('chain_hash').notNull(),
    manifestHash: hash('manifest_hash'),
    createdAt: instant('created_at').notNull(),
    updatedAt: instant('updated_at').notNull(),
  },
  (t) => [
    foreignKey({
      name: 'creation_cut_freeze_fk',
      columns: [t.freezeOperationId, t.freezeMode, t.freezeVersion],
      foreignColumns: [
        creationSourceOperations.id,
        creationSourceOperations.mode,
        creationSourceOperations.version,
      ],
    }),
    uniqueIndex('creation_cut_open_freeze_uq')
      .on(t.freezeOperationId)
      .where(sql`${t.state}<>'aborted'`),
    check(
      'creation_cut_header_check',
      sql`(${t.freezeMode}='frozen' and ${t.freezeVersion}=1 and ${t.revision}>=0 and ${t.state} in ('capturing','captured','manifest_sealed','aborted','activated') and jsonb_typeof(${t.view})='object' and ${t.updatedAt}>=${t.createdAt}) is true`,
    ),
    check(
      'creation_cut_hash_check',
      sql`(${t.viewHash} ~ '^[0-9a-f]{64}$' and ${t.chainHash} ~ '^[0-9a-f]{64}$' and (${t.manifestHash} is null or ${t.manifestHash} ~ '^[0-9a-f]{64}$')) is true`,
    ),
  ],
)

/** Reconciliation appends a revision; an accepted import never loses its original snapshot. */
export const creationSourceCutItems = members.table(
  'creation_source_cut_items',
  {
    cutId: uuid('cut_id')
      .notNull()
      .references(() => creationSourceCuts.id),
    keyHash: hash('key_hash').notNull(),
    itemRevision: integer('item_revision').notNull(),
    previousItemHash: hash('previous_item_hash'),
    itemHash: hash('item_hash').notNull(),
    isCurrent: boolean('is_current').notNull(),
    planId: uuid('plan_id').notNull(),
    userId: uuid('user_id').notNull(),
    physicalAudience: text('physical_audience').$type<'adult' | 'kids'>().notNull(),
    scope: text('scope').$type<'item' | 'inventory' | 'causal_unit'>().notNull(),
    tool: creationToolEnum('tool').notNull(),
    scopeRef: varchar('scope_ref', { length: 64 }).notNull(),
    sourceHash: hash('source_hash').notNull(),
    summaryHash: hash('summary_hash').notNull(),
    classification: text('classification').$type<'anchored' | 'needs_resolution'>().notNull(),
    resolutionReason: text('resolution_reason'),
    decisionId: uuid('decision_id'),
    decisionHash: hash('decision_hash'),
    identityHash: hash('identity_hash'),
    bindingHash: hash('binding_hash'),
    ...target(),
    snapshot: jsonb('snapshot').$type<CreationCutItemSnapshot>().notNull(),
  },
  (t) => [
    primaryKey({ name: 'creation_cut_items_pk', columns: [t.cutId, t.keyHash, t.itemRevision] }),
    unique('creation_cut_items_receipt_uq').on(t.cutId, t.keyHash, t.itemHash),
    unique('creation_cut_items_admission_uq').on(
      t.cutId,
      t.keyHash,
      t.itemHash,
      t.tool,
      t.scopeRef,
      t.targetKind,
      t.targetId,
      t.targetCreatorAccountSnapshotId,
      t.targetAuthCreatedAt,
      t.sourceHash,
    ),
    uniqueIndex('creation_cut_items_current_uq').on(t.cutId, t.keyHash).where(sql`${t.isCurrent}`),
    index('creation_cut_items_cursor_idx').on(t.cutId, t.userId).where(sql`${t.isCurrent}`),
    foreignKey({
      name: 'creation_cut_items_capture_fk',
      columns: [t.planId, t.userId, t.physicalAudience, t.scope, t.tool, t.scopeRef, t.sourceHash],
      foreignColumns: [
        creationHistoryItems.planId,
        creationHistoryItems.userId,
        creationHistoryItems.physicalAudience,
        creationHistoryItems.scope,
        creationHistoryItems.tool,
        creationHistoryItems.scopeRef,
        creationHistoryItems.sourceHash,
      ],
    }),
    foreignKey({
      name: 'creation_cut_items_previous_fk',
      columns: [t.cutId, t.keyHash, t.previousItemHash],
      foreignColumns: [t.cutId, t.keyHash, t.itemHash],
    }),
    foreignKey({
      name: 'creation_cut_items_decision_fk',
      columns: [t.decisionId, t.userId, t.physicalAudience, t.scope, t.tool, t.scopeRef],
      foreignColumns: [
        creationHistoryDecisions.id,
        creationHistoryDecisions.userId,
        creationHistoryDecisions.physicalAudience,
        creationHistoryDecisions.scope,
        creationHistoryDecisions.tool,
        creationHistoryDecisions.scopeRef,
      ],
    }),
    foreignKey({
      name: 'creation_cut_items_binding_fk',
      columns: [
        t.decisionId,
        t.userId,
        t.physicalAudience,
        t.scope,
        t.tool,
        t.scopeRef,
        t.targetKind,
        t.targetCreatorAccountSnapshotId,
        t.sourceHash,
      ],
      foreignColumns: [
        creationHistoryDecisions.id,
        creationHistoryDecisions.userId,
        creationHistoryDecisions.physicalAudience,
        creationHistoryDecisions.scope,
        creationHistoryDecisions.tool,
        creationHistoryDecisions.scopeRef,
        creationHistoryDecisions.targetKind,
        creationHistoryDecisions.targetCreatorAccountSnapshotId,
        creationHistoryDecisions.sourceHash,
      ],
    }),
    foreignKey({
      name: 'creation_cut_items_generation_fk',
      columns: [t.targetKind, t.targetId, t.targetCreatorAccountSnapshotId, t.targetAuthCreatedAt],
      foreignColumns: [
        creationSubjectGenerations.subjectKind,
        creationSubjectGenerations.subjectId,
        creationSubjectGenerations.creatorAccountSnapshotId,
        creationSubjectGenerations.authCreatedAt,
      ],
    }),
    check(
      'creation_cut_items_revision_check',
      sql`(${t.itemRevision}>=0 and ((${t.itemRevision}=0 and ${t.previousItemHash} is null) or (${t.itemRevision}>0 and ${t.previousItemHash} ~ '^[0-9a-f]{64}$')) and jsonb_typeof(${t.snapshot})='object') is true`,
    ),
    check(
      'creation_cut_items_classification_check',
      sql`((
    ${t.classification}='anchored' and ${t.resolutionReason} is null and ${t.decisionId} is not null and ${t.decisionHash} ~ '^[0-9a-f]{64}$' and ${t.identityHash} ~ '^[0-9a-f]{64}$' and ${t.bindingHash} ~ '^[0-9a-f]{64}$' and ${t.targetKind} in ('adult_account','learner_profile') and ${t.targetId}=${t.userId} and ${t.targetCreatorAccountSnapshotId} is not null and ${t.targetAuthCreatedAt} is not null and ${t.targetGenerationHash} ~ '^[0-9a-f]{64}$' and (${t.targetKind}<>'adult_account' or ${t.targetCreatorAccountSnapshotId}=${t.targetId})
    ) or (
    ${t.classification}='needs_resolution' and ${t.resolutionReason} in ('unclassified','retained_review','generation_unclassified','binding_unproven','origin_unproven') and ${t.decisionHash} is null and ${t.identityHash} is null and ${t.bindingHash} is null and ${t.targetKind} is null and ${t.targetId} is null and ${t.targetCreatorAccountSnapshotId} is null and ${t.targetAuthCreatedAt} is null and ${t.targetGenerationHash} is null
    )) is true`,
    ),
    check(
      'creation_cut_items_hash_check',
      sql`(${t.keyHash} ~ '^[0-9a-f]{64}$' and ${t.itemHash} ~ '^[0-9a-f]{64}$' and ${t.sourceHash} ~ '^[0-9a-f]{64}$' and ${t.summaryHash} ~ '^[0-9a-f]{64}$') is true`,
    ),
    check(
      'creation_cut_items_pending_check',
      sql`(${t.classification}<>'needs_resolution' or ((${t.resolutionReason}='unclassified')=(${t.decisionId} is null))) is true`,
    ),
  ],
)

/** Closed operation union; global commands have no fabricated subject, tool or admission. */
export const creationSourceCutOperations = members.table(
  'creation_source_cut_operations',
  {
    id: uuid('id').primaryKey(),
    cutId: uuid('cut_id')
      .notNull()
      .references(() => creationSourceCuts.id),
    kind: text('kind').$type<CreationCutCommand['action']>().notNull(),
    actorId: uuid('actor_id').notNull(),
    requestHash: hash('request_hash').notNull(),
    resultRevision: integer('result_revision').notNull(),
    resultViewHash: hash('result_view_hash').notNull(),
    record: jsonb('record').$type<CreationCutOperationRecord>().notNull(),
    recordHash: hash('record_hash').notNull(),
    keyHash: hash('key_hash'),
    itemHash: hash('item_hash'),
    sourceHash: hash('source_hash'),
    tool: creationToolEnum('tool'),
    scopeRef: varchar('scope_ref', { length: 64 }),
    ...target(),
    targetDomain: text('target_domain').$type<'creations'>(),
    targetDomainReceiptRef: uuid('target_domain_receipt_ref'),
    targetDomainOriginHash: hash('target_domain_origin_hash'),
    admissionId: uuid('admission_id'),
    admissionKind: text('admission_kind').$type<'import_admission'>(),
    admissionHash: hash('admission_hash'),
    createdAt: instant('created_at').notNull(),
  },
  (t) => [
    unique('creation_cut_operations_revision_uq').on(t.cutId, t.resultRevision),
    unique('creation_cut_operations_kind_uq').on(t.id, t.kind, t.cutId),
    unique('creation_cut_operations_admission_uq').on(
      t.id,
      t.kind,
      t.cutId,
      t.keyHash,
      t.itemHash,
      t.tool,
      t.scopeRef,
      t.targetKind,
      t.targetId,
      t.targetCreatorAccountSnapshotId,
      t.targetAuthCreatedAt,
      t.recordHash,
    ),
    foreignKey({
      name: 'creation_cut_operation_item_fk',
      columns: [
        t.cutId,
        t.keyHash,
        t.itemHash,
        t.tool,
        t.scopeRef,
        t.targetKind,
        t.targetId,
        t.targetCreatorAccountSnapshotId,
        t.targetAuthCreatedAt,
        t.sourceHash,
      ],
      foreignColumns: [
        creationSourceCutItems.cutId,
        creationSourceCutItems.keyHash,
        creationSourceCutItems.itemHash,
        creationSourceCutItems.tool,
        creationSourceCutItems.scopeRef,
        creationSourceCutItems.targetKind,
        creationSourceCutItems.targetId,
        creationSourceCutItems.targetCreatorAccountSnapshotId,
        creationSourceCutItems.targetAuthCreatedAt,
        creationSourceCutItems.sourceHash,
      ],
    }),
    foreignKey({
      name: 'creation_cut_operation_generation_fk',
      columns: [t.targetKind, t.targetId, t.targetCreatorAccountSnapshotId, t.targetAuthCreatedAt],
      foreignColumns: [
        creationSubjectGenerations.subjectKind,
        creationSubjectGenerations.subjectId,
        creationSubjectGenerations.creatorAccountSnapshotId,
        creationSubjectGenerations.authCreatedAt,
      ],
    }),
    foreignKey({
      name: 'creation_cut_operation_domain_fk',
      columns: [
        t.targetKind,
        t.targetId,
        t.targetCreatorAccountSnapshotId,
        t.targetAuthCreatedAt,
        t.targetDomain,
        t.targetDomainReceiptRef,
        t.targetDomainOriginHash,
      ],
      foreignColumns: [
        subjectDomainOrigins.subjectKind,
        subjectDomainOrigins.subjectId,
        subjectDomainOrigins.creatorAccountSnapshotId,
        subjectDomainOrigins.authCreatedAt,
        subjectDomainOrigins.domain,
        subjectDomainOrigins.receiptRef,
        subjectDomainOrigins.originHash,
      ],
    }),
    foreignKey({
      name: 'creation_cut_operation_admission_fk',
      columns: [t.admissionId, t.admissionKind, t.cutId],
      foreignColumns: [t.id, t.kind, t.cutId],
    }),
    check(
      'creation_cut_operation_union_check',
      sql`(
    (${t.kind} in ('begin','capture','reconcile','seal_manifest','abort','activate','deactivate') and ${t.keyHash} is null and ${t.itemHash} is null and ${t.sourceHash} is null and ${t.tool} is null and ${t.scopeRef} is null and ${t.targetKind} is null and ${t.targetId} is null and ${t.targetCreatorAccountSnapshotId} is null and ${t.targetAuthCreatedAt} is null and ${t.targetGenerationHash} is null and ${t.targetDomain} is null and ${t.targetDomainReceiptRef} is null and ${t.targetDomainOriginHash} is null and ${t.admissionId} is null and ${t.admissionKind} is null and ${t.admissionHash} is null)
    or (${t.kind}='import_admission' and ${t.keyHash} ~ '^[0-9a-f]{64}$' and ${t.itemHash} ~ '^[0-9a-f]{64}$' and ${t.sourceHash} ~ '^[0-9a-f]{64}$' and ${t.tool} is not null and ${t.scopeRef} is not null and ${t.targetKind} in ('adult_account','learner_profile') and ${t.targetId} is not null and ${t.targetCreatorAccountSnapshotId} is not null and ${t.targetAuthCreatedAt} is not null and ${t.targetGenerationHash} ~ '^[0-9a-f]{64}$' and ${t.targetDomain}='creations' and ${t.targetDomainReceiptRef} is not null and ${t.targetDomainOriginHash} ~ '^[0-9a-f]{64}$' and (${t.targetKind}<>'adult_account' or ${t.targetId}=${t.targetCreatorAccountSnapshotId}) and ${t.admissionId} is null and ${t.admissionKind} is null and ${t.admissionHash} is null)
    or (${t.kind}='import_commit' and ${t.keyHash} is null and ${t.itemHash} is null and ${t.sourceHash} is null and ${t.tool} is null and ${t.scopeRef} is null and ${t.targetKind} is null and ${t.targetId} is null and ${t.targetCreatorAccountSnapshotId} is null and ${t.targetAuthCreatedAt} is null and ${t.targetGenerationHash} is null and ${t.targetDomain} is null and ${t.targetDomainReceiptRef} is null and ${t.targetDomainOriginHash} is null and ${t.admissionId} is not null and ${t.admissionKind}='import_admission' and ${t.admissionHash} ~ '^[0-9a-f]{64}$')
    ) is true`,
    ),
    check(
      'creation_cut_operation_record_check',
      sql`(${t.resultRevision}>=0 and ${t.resultViewHash} ~ '^[0-9a-f]{64}$' and jsonb_typeof(${t.record})='object' and ${t.recordHash} ~ '^[0-9a-f]{64}$' and ${t.requestHash} ~ '^[0-9a-f]{64}$') is true`,
    ),
  ],
)

/** Private byte receipts, never document payloads or transient authorization. No independent worker. */
export const creationSourceImportObjects = members.table(
  'creation_source_import_objects',
  {
    admissionId: uuid('admission_id').notNull(),
    admissionKind: text('admission_kind').$type<'import_admission'>().notNull(),
    cutId: uuid('cut_id').notNull(),
    keyHash: hash('key_hash').notNull(),
    itemHash: hash('item_hash').notNull(),
    tool: creationToolEnum('tool').notNull(),
    scopeRef: varchar('scope_ref', { length: 64 }).notNull(),
    targetKind: text('target_kind').$type<LearningSubject['kind']>().notNull(),
    targetId: uuid('target_id').notNull(),
    targetCreatorAccountSnapshotId: uuid('target_creator_account_snapshot_id').notNull(),
    targetAuthCreatedAt: instant('target_auth_created_at').notNull(),
    admissionHash: hash('admission_hash').notNull(),
    sourceKeyHash: hash('source_key_hash').notNull(),
    targetKeyHash: hash('target_key_hash').notNull(),
    sourceStorageKey: text('source_storage_key').notNull(),
    targetStorageKey: text('target_storage_key').notNull(),
    role: text('role').$type<'main' | 'part' | 'staged' | 'inventory' | 'causal'>().notNull(),
    state: text('state').$type<'planned' | 'measured'>().notNull(),
    receipt: jsonb('receipt').$type<CreationCutObjectReceipt>(),
    receiptHash: hash('receipt_hash'),
  },
  (t) => [
    primaryKey({
      name: 'creation_import_objects_pk',
      columns: [t.admissionId, t.sourceKeyHash, t.targetKeyHash],
    }),
    // Virada, lote V4: a mesma chave de destino volta num corte novo depois de um corte abortado.
    unique('creation_import_objects_cut_target_uq').on(t.cutId, t.targetStorageKey),
    index('creation_import_objects_cut_idx').on(t.cutId, t.state),
    foreignKey({
      name: 'creation_import_objects_admission_fk',
      columns: [
        t.admissionId,
        t.admissionKind,
        t.cutId,
        t.keyHash,
        t.itemHash,
        t.tool,
        t.scopeRef,
        t.targetKind,
        t.targetId,
        t.targetCreatorAccountSnapshotId,
        t.targetAuthCreatedAt,
        t.admissionHash,
      ],
      foreignColumns: [
        creationSourceCutOperations.id,
        creationSourceCutOperations.kind,
        creationSourceCutOperations.cutId,
        creationSourceCutOperations.keyHash,
        creationSourceCutOperations.itemHash,
        creationSourceCutOperations.tool,
        creationSourceCutOperations.scopeRef,
        creationSourceCutOperations.targetKind,
        creationSourceCutOperations.targetId,
        creationSourceCutOperations.targetCreatorAccountSnapshotId,
        creationSourceCutOperations.targetAuthCreatedAt,
        creationSourceCutOperations.recordHash,
      ],
    }),
    check(
      'creation_import_objects_receipt_check',
      sql`(${t.admissionKind}='import_admission' and ${t.role} in ('main','part','staged','inventory','causal') and ((${t.state}='planned' and ${t.receipt} is null and ${t.receiptHash} is null) or (${t.state}='measured' and jsonb_typeof(${t.receipt})='object' and ${t.receiptHash} ~ '^[0-9a-f]{64}$'))) is true`,
    ),
    check(
      'creation_import_objects_hash_check',
      sql`(${t.sourceKeyHash} ~ '^[0-9a-f]{64}$' and ${t.targetKeyHash} ~ '^[0-9a-f]{64}$' and ${t.admissionHash} ~ '^[0-9a-f]{64}$' and ${t.sourceStorageKey}<>${t.targetStorageKey}) is true`,
    ),
    check(
      'creation_import_objects_keys_check',
      sql`(length(${t.sourceStorageKey}) between 1 and 1024 and length(${t.targetStorageKey}) between 1 and 1024 and ${t.sourceKeyHash}=encode(sha256(convert_to(${t.sourceStorageKey},'UTF8')),'hex') and ${t.targetKeyHash}=encode(sha256(convert_to(${t.targetStorageKey},'UTF8')),'hex') and (${t.receipt} is null or (${t.receipt}->>'sourceKeyHash'=${t.sourceKeyHash} and ${t.receipt}->>'targetKeyHash'=${t.targetKeyHash}))) is true`,
    ),
  ],
)

/**
 * Virada, lote V7a: os itens que o selo registra como pulados, com o motivo do sujeito (a régua da
 * importação). O sujeito pulado não entra na virada; nada é descartado calado. Nasce na transação
 * do próprio selo e nunca muda.
 */
export const creationSourceCutSkips = members.table(
  'creation_source_cut_skips',
  {
    cutId: uuid('cut_id').notNull(),
    keyHash: hash('key_hash').notNull(),
    itemHash: hash('item_hash').notNull(),
    sealOperationId: uuid('seal_operation_id').notNull(),
    sealKind: text('seal_kind').$type<'seal_manifest'>().notNull(),
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    reason: text('reason').$type<CreationCutSkipReason>().notNull(),
    classification: text('classification').$type<'anchored' | 'needs_resolution'>().notNull(),
  },
  (t) => [
    primaryKey({ name: 'creation_cut_skips_pk', columns: [t.cutId, t.keyHash] }),
    foreignKey({
      name: 'creation_cut_skips_item_fk',
      columns: [t.cutId, t.keyHash, t.itemHash],
      foreignColumns: [
        creationSourceCutItems.cutId,
        creationSourceCutItems.keyHash,
        creationSourceCutItems.itemHash,
      ],
    }),
    foreignKey({
      name: 'creation_cut_skips_seal_fk',
      columns: [t.sealOperationId, t.sealKind, t.cutId],
      foreignColumns: [
        creationSourceCutOperations.id,
        creationSourceCutOperations.kind,
        creationSourceCutOperations.cutId,
      ],
    }),
    check(
      'creation_cut_skips_check',
      sql`(${t.sealKind}='seal_manifest' and ${t.subjectKind} in ('adult_account','learner_profile') and ${t.reason} in ('fenced','erased','school_origin','conflicting_origin','same_uuid','native_canonical','not_anchored') and ${t.classification} in ('anchored','needs_resolution') and ${t.keyHash} ~ '^[0-9a-f]{64}$' and ${t.itemHash} ~ '^[0-9a-f]{64}$') is true`,
    ),
  ],
)

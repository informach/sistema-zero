/**
 * Canonical storage schema under Root review. Exported for official DDL generation;
 * no repository, DI or runtime consumes these tables yet. V1 tables remain unchanged.
 */
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import type { PensaJsonObject, PensaOperationBudget } from '@sistemazero/core/pensa'
import type {
  PensaAcceptedEffect,
  PensaHashedCommand,
  PensaLegacyRevisionRecord,
  PensaObjectManifest,
  PensaQualifiedCheckpointSnapshot,
  PensaQualifiedCreationRef,
  PensaQualifiedDraft,
  PensaQualifiedMessage,
  PensaQualifiedProgress,
  PensaQualifiedRevision,
  PensaStoredObject,
} from '@sistemazero/core/pensa-execution'
import { sql } from 'drizzle-orm'
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  type PgTableExtraConfigValue,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { creationSubjectGenerations } from './creation-subject-generation.schema'

const pensa = pgSchema('members')
type SubjectKind = LearningStorageIdentity['kind']
const instant = (name: string) =>
  timestamp(name, { withTimezone: true, precision: 6, mode: 'string' })
const subjectColumns = () => ({
  subjectKind: text('subject_kind').$type<SubjectKind>().notNull(),
  subjectId: uuid('subject_id').notNull(),
  creatorAccountSnapshotId: uuid('creator_account_snapshot_id').notNull(),
  generationCreatedAt: instant('auth_created_at').notNull(),
})
const authorColumns = () => ({
  authorKind: text('author_kind').$type<SubjectKind>().notNull(),
  authorId: uuid('author_id').notNull(),
  authorCreatorAccountSnapshotId: uuid('author_creator_account_snapshot_id').notNull(),
  authorGenerationCreatedAt: instant('author_auth_created_at').notNull(),
})
function subjectFk(name: string, columns: [AnyPgColumn, AnyPgColumn, AnyPgColumn, AnyPgColumn]) {
  return foreignKey({
    name,
    columns,
    foreignColumns: [
      creationSubjectGenerations.subjectKind,
      creationSubjectGenerations.subjectId,
      creationSubjectGenerations.creatorAccountSnapshotId,
      creationSubjectGenerations.authCreatedAt,
    ],
  }).onDelete('restrict')
}
function owned(
  name: string,
  t: {
    subjectKind: AnyPgColumn
    subjectId: AnyPgColumn
    creatorAccountSnapshotId: AnyPgColumn
    generationCreatedAt: AnyPgColumn
  },
) {
  return subjectFk(name, [
    t.subjectKind,
    t.subjectId,
    t.creatorAccountSnapshotId,
    t.generationCreatedAt,
  ])
}

/** Provenance ledger, not a bearer permission. Issuer/decision workflow is U3.2, never a GET. */
export const learningPensaBindings = pensa.table(
  'learning_pensa_bindings',
  {
    id: uuid('id').primaryKey(),
    ...subjectColumns(),
    source: text('source').$type<'native_acceptance' | 'reviewed_history'>().notNull(),
    operationId: uuid('operation_id').notNull(),
    sourceSha256: text('source_sha256').notNull(),
    identityFactsSha256: text('identity_facts_sha256').notNull(),
    bindingSha256: text('binding_sha256').notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (t) => [
    owned('learning_pensa_binding_subject_fk', t),
    unique('learning_pensa_binding_provenance_uq').on(
      t.id,
      t.subjectKind,
      t.subjectId,
      t.creatorAccountSnapshotId,
      t.generationCreatedAt,
    ),
    check(
      'learning_pensa_binding_source_ck',
      sql`${t.source} in ('native_acceptance','reviewed_history')`,
    ),
    check(
      'learning_pensa_binding_hash_ck',
      sql`${t.sourceSha256} ~ '^[a-f0-9]{64}$' and ${t.identityFactsSha256} ~ '^[a-f0-9]{64}$' and ${t.bindingSha256} ~ '^[a-f0-9]{64}$'`,
    ),
  ],
)
function bindingFk(
  name: string,
  t: {
    bindingId: AnyPgColumn
    subjectKind: AnyPgColumn
    subjectId: AnyPgColumn
    creatorAccountSnapshotId: AnyPgColumn
    generationCreatedAt: AnyPgColumn
  },
) {
  return foreignKey({
    name,
    columns: [
      t.bindingId,
      t.subjectKind,
      t.subjectId,
      t.creatorAccountSnapshotId,
      t.generationCreatedAt,
    ],
    foreignColumns: [
      learningPensaBindings.id,
      learningPensaBindings.subjectKind,
      learningPensaBindings.subjectId,
      learningPensaBindings.creatorAccountSnapshotId,
      learningPensaBindings.generationCreatedAt,
    ],
  }).onDelete('restrict')
}
export const learningPensaProjects = pensa.table(
  'learning_pensa_projects',
  {
    id: uuid('id').primaryKey(),
    ...subjectColumns(),
    bindingId: uuid('binding_id').notNull(),
    name: text('name').notNull(),
    status: text('status').$type<'active' | 'archived'>().notNull(),
    paused: boolean('paused').notNull(),
    metadataRevision: integer('metadata_revision').notNull(),
    teamRevision: integer('team_revision').notNull(),
    executionRevision: integer('execution_revision').notNull(),
    activeRevisionId: uuid('active_revision_id'),
    shareCode: text('share_code'),
    gameCreation: jsonb('game_creation').$type<PensaQualifiedCreationRef>(),
    restoredSaveRevision: text('restored_save_revision'),
    createdAt: instant('created_at').notNull(),
    updatedAt: instant('updated_at').notNull(),
  },
  (t): PgTableExtraConfigValue[] => [
    bindingFk('learning_pensa_project_binding_fk', t),
    foreignKey({
      name: 'learning_pensa_active_revision_fk',
      columns: [t.id, t.activeRevisionId],
      foreignColumns: [learningPensaRevisions.projectId, learningPensaRevisions.id],
    }).onDelete('restrict'),
    uniqueIndex('learning_pensa_share_code_uq')
      .on(t.shareCode)
      .where(sql`${t.shareCode} is not null`),
    index('learning_pensa_project_owner_idx').on(t.subjectKind, t.subjectId, t.status),
    check('learning_pensa_project_status_ck', sql`${t.status} in ('active','archived')`),
    check(
      'learning_pensa_project_revisions_ck',
      sql`${t.metadataRevision}>=0 and ${t.teamRevision}>=0 and ${t.executionRevision}>=0`,
    ),
  ],
)
export const learningPensaParticipants = pensa.table(
  'learning_pensa_participants',
  {
    id: uuid('id').notNull(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => learningPensaProjects.id, { onDelete: 'cascade' }),
    ...subjectColumns(),
    bindingId: uuid('binding_id').notNull(),
    state: text('state').$type<'active' | 'left' | 'removed'>().notNull(),
    code: boolean('code').notNull(),
    art: boolean('art').notNull(),
    acceptanceSha256: text('acceptance_sha256').notNull(),
    joinedAt: instant('joined_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.projectId, t.subjectKind, t.subjectId] }),
    unique('learning_pensa_participant_id_uq').on(t.id),
    bindingFk('learning_pensa_participant_binding_fk', t),
    uniqueIndex('learning_pensa_programmer_uq')
      .on(t.projectId)
      .where(sql`${t.code} and ${t.state}='active'`),
    check('learning_pensa_participant_state_ck', sql`${t.state} in ('active','left','removed')`),
    check('learning_pensa_participant_hash_ck', sql`${t.acceptanceSha256} ~ '^[a-f0-9]{64}$'`),
  ],
)
export const learningPensaRevisions = pensa.table(
  'learning_pensa_revisions',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references((): AnyPgColumn => learningPensaProjects.id, { onDelete: 'cascade' }),
    ...subjectColumns(),
    number: integer('number').notNull(),
    previousRevisionId: uuid('previous_revision_id'),
    snapshot: jsonb('snapshot').$type<PensaQualifiedRevision>().notNull(),
    snapshotSha256: text('snapshot_sha256').notNull(),
    legacyRecord: jsonb('legacy_record').$type<PensaLegacyRevisionRecord>(),
    acceptedAt: instant('accepted_at').notNull(),
  },
  (t): PgTableExtraConfigValue[] => [
    owned('learning_pensa_revision_subject_fk', t),
    unique('learning_pensa_revision_project_id_uq').on(t.projectId, t.id),
    unique('learning_pensa_revision_number_uq').on(t.projectId, t.number),
    foreignKey({
      name: 'learning_pensa_previous_revision_fk',
      columns: [t.projectId, t.previousRevisionId],
      foreignColumns: [t.projectId, t.id],
    }).onDelete('restrict'),
    check(
      'learning_pensa_revision_content_ck',
      sql`(${t.number}>0 and ${t.snapshotSha256} ~ '^[a-f0-9]{64}$' and ${t.snapshot}->>'id'=${t.id}::text and ${t.snapshot}->>'projectId'=${t.projectId}::text) is true`,
    ),
  ],
)
export const learningPensaDrafts = pensa.table(
  'learning_pensa_drafts',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => learningPensaProjects.id, { onDelete: 'cascade' }),
    baseRevisionId: uuid('base_revision_id'),
    revision: integer('revision').notNull(),
    status: text('status').notNull(),
    data: jsonb('data').$type<PensaQualifiedDraft>().notNull(),
    updatedAt: instant('updated_at').notNull(),
  },
  (t) => [
    foreignKey({
      name: 'learning_pensa_draft_base_fk',
      columns: [t.projectId, t.baseRevisionId],
      foreignColumns: [learningPensaRevisions.projectId, learningPensaRevisions.id],
    }).onDelete('restrict'),
    unique('learning_pensa_draft_project_id_uq').on(t.projectId, t.id),
    uniqueIndex('learning_pensa_active_draft_uq')
      .on(t.projectId)
      .where(sql`${t.status} in ('collecting','needs_choice','ready')`),
    check(
      'learning_pensa_draft_status_ck',
      sql`${t.status} in ('collecting','needs_choice','ready','accepted','discarded') and ${t.revision}>=0`,
    ),
  ],
)
export const learningPensaProgress = pensa.table(
  'learning_pensa_progress',
  {
    projectId: uuid('project_id')
      .notNull()
      .references(() => learningPensaProjects.id, { onDelete: 'cascade' }),
    missionId: uuid('mission_id').notNull(),
    revisionId: uuid('revision_id').notNull(),
    progressRevision: integer('progress_revision').notNull(),
    data: jsonb('data').$type<PensaQualifiedProgress>().notNull(),
    updatedAt: instant('updated_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.projectId, t.missionId] }),
    foreignKey({
      name: 'learning_pensa_progress_revision_fk',
      columns: [t.projectId, t.revisionId],
      foreignColumns: [learningPensaRevisions.projectId, learningPensaRevisions.id],
    }).onDelete('restrict'),
    check(
      'learning_pensa_progress_content_ck',
      sql`(${t.progressRevision}>=0 and ${t.data}->>'missionId'=${t.missionId}::text) is true`,
    ),
  ],
)
export const learningPensaMessages = pensa.table(
  'learning_pensa_messages',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => learningPensaProjects.id, { onDelete: 'cascade' }),
    ...subjectColumns(),
    data: jsonb('data').$type<PensaQualifiedMessage>().notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (t) => [
    owned('learning_pensa_message_subject_fk', t),
    index('learning_pensa_message_page_idx').on(t.projectId, t.createdAt, t.id),
  ],
)

/** Durable receipt survives removal of the head. Private command body can be redacted by policy. */
export const learningPensaCommands = pensa.table(
  'learning_pensa_commands',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id').notNull(),
    ...subjectColumns(),
    requestId: uuid('request_id').notNull(),
    hashVersion: text('hash_version').$type<PensaHashedCommand['hashVersion']>().notNull(),
    requestSha256: text('request_sha256').notNull(),
    kind: text('kind').notNull(),
    command: jsonb('command').$type<PensaHashedCommand>(),
    acceptedAt: instant('accepted_at').notNull(),
  },
  (t) => [
    owned('learning_pensa_command_subject_fk', t),
    unique('learning_pensa_command_request_uq').on(t.requestId),
    unique('learning_pensa_command_hash_uq').on(
      t.projectId,
      t.requestId,
      t.hashVersion,
      t.requestSha256,
    ),
    check(
      'learning_pensa_command_hash_ck',
      sql`${t.hashVersion} in ('legacy_actor_v1','subject_v1') and ${t.requestSha256} ~ '^[a-f0-9]{64}$'`,
    ),
  ],
)
export const learningPensaEffects = pensa.table(
  'learning_pensa_effects',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id').notNull(),
    ...subjectColumns(),
    ...authorColumns(),
    commandRequestId: uuid('command_request_id').notNull(),
    commandHashVersion: text('command_hash_version').notNull(),
    commandSha256: text('command_sha256').notNull(),
    kind: text('kind').$type<PensaAcceptedEffect['kind']>().notNull(),
    record: jsonb('record').$type<PensaAcceptedEffect>().notNull(),
    recordSha256: text('record_sha256').notNull(),
    status: text('status')
      .$type<'accepted' | 'running' | 'completed' | 'cancelled' | 'needs_review'>()
      .notNull(),
    leaseId: uuid('lease_id'),
    leaseUntil: instant('lease_until'),
    acceptedAt: instant('accepted_at').notNull(),
  },
  (t) => [
    owned('learning_pensa_effect_recipient_fk', t),
    subjectFk('learning_pensa_effect_author_fk', [
      t.authorKind,
      t.authorId,
      t.authorCreatorAccountSnapshotId,
      t.authorGenerationCreatedAt,
    ]),
    foreignKey({
      name: 'learning_pensa_effect_command_fk',
      columns: [t.projectId, t.commandRequestId, t.commandHashVersion, t.commandSha256],
      foreignColumns: [
        learningPensaCommands.projectId,
        learningPensaCommands.requestId,
        learningPensaCommands.hashVersion,
        learningPensaCommands.requestSha256,
      ],
    }).onDelete('restrict'),
    unique('learning_pensa_effect_project_uq').on(t.projectId, t.id),
    check(
      'learning_pensa_effect_kind_ck',
      sql`${t.kind} in ('planning','help','voice','checkpoint_copy','restore_copy','reward','cleanup')`,
    ),
    check(
      'learning_pensa_effect_status_ck',
      sql`${t.status} in ('accepted','running','completed','cancelled','needs_review') and ((${t.leaseId} is null)=(${t.leaseUntil} is null))`,
    ),
    check(
      'learning_pensa_effect_content_ck',
      sql`(${t.record}->>'id'=${t.id}::text and ${t.record}->>'projectId'=${t.projectId}::text and ${t.record}->>'kind'=${t.kind} and ${t.recordSha256} ~ '^[a-f0-9]{64}$') is true`,
    ),
  ],
)
export const learningPensaOperations = pensa.table(
  'learning_pensa_operations',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => learningPensaProjects.id, { onDelete: 'cascade' }),
    effectId: uuid('effect_id').notNull(),
    ...subjectColumns(),
    draftId: uuid('draft_id'),
    kind: text('kind').$type<'planning' | 'help' | 'checkpoint' | 'restore'>().notNull(),
    inputRevision: integer('input_revision').notNull(),
    attempts: integer('attempts').notNull(),
    status: text('status').notNull(),
    step: text('step').notNull(),
    calls: integer('calls').notNull(),
    budget: jsonb('budget').$type<PensaOperationBudget>().notNull(),
    input: jsonb('input').$type<PensaJsonObject>().notNull(),
    output: jsonb('output').$type<PensaJsonObject>().notNull(),
    leaseId: uuid('lease_id'),
    leaseUntil: instant('lease_until'),
    errorCode: text('error_code'),
    createdAt: instant('created_at').notNull(),
    updatedAt: instant('updated_at').notNull(),
  },
  (t) => [
    owned('learning_pensa_operation_subject_fk', t),
    foreignKey({
      name: 'learning_pensa_operation_effect_fk',
      columns: [t.projectId, t.effectId],
      foreignColumns: [learningPensaEffects.projectId, learningPensaEffects.id],
    }).onDelete('restrict'),
    foreignKey({
      name: 'learning_pensa_operation_draft_fk',
      columns: [t.projectId, t.draftId],
      foreignColumns: [learningPensaDrafts.projectId, learningPensaDrafts.id],
    }).onDelete('restrict'),
    check(
      'learning_pensa_operation_state_ck',
      sql`${t.status} in ('queued','running','waiting','succeeded','failed','cancelled') and ${t.kind} in ('planning','help','checkpoint','restore') and ${t.calls}>=0 and ${t.attempts}>=0 and ${t.inputRevision}>=0 and ((${t.leaseId} is null)=(${t.leaseUntil} is null))`,
    ),
  ],
)
export const learningPensaObjects = pensa.table(
  'learning_pensa_objects',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id').notNull(),
    effectId: uuid('effect_id').notNull(),
    ...subjectColumns(),
    storageKey: text('storage_key').notNull(),
    sha256: text('sha256').notNull(),
    bytes: bigint('bytes', { mode: 'number' }).notNull(),
    kind: text('kind').$type<PensaStoredObject['kind']>().notNull(),
    state: text('state')
      .$type<'reserved' | 'verified' | 'published' | 'orphan' | 'retired'>()
      .notNull(),
  },
  (t) => [
    owned('learning_pensa_object_subject_fk', t),
    foreignKey({
      name: 'learning_pensa_object_effect_fk',
      columns: [t.projectId, t.effectId],
      foreignColumns: [learningPensaEffects.projectId, learningPensaEffects.id],
    }).onDelete('restrict'),
    unique('learning_pensa_object_storage_uq').on(t.storageKey),
    unique('learning_pensa_object_project_uq').on(t.id, t.projectId),
    unique('learning_pensa_object_hash_uq').on(t.id, t.projectId, t.sha256, t.bytes),
    check(
      'learning_pensa_object_data_ck',
      sql`${t.sha256} ~ '^[a-f0-9]{64}$' and ${t.bytes}>0 and ${t.bytes}<=9007199254740991 and ${t.state} in ('reserved','verified','published','orphan','retired') and ${t.kind} in ('studio_root','asset_part','checkpoint_root','checkpoint_part','voice')`,
    ),
  ],
)
export const learningPensaManifests = pensa.table(
  'learning_pensa_manifests',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id').notNull(),
    effectId: uuid('effect_id').notNull(),
    manifest: jsonb('manifest').$type<PensaObjectManifest>().notNull(),
    sha256: text('sha256').notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (t) => [
    foreignKey({
      name: 'learning_pensa_manifest_effect_fk',
      columns: [t.projectId, t.effectId],
      foreignColumns: [learningPensaEffects.projectId, learningPensaEffects.id],
    }).onDelete('restrict'),
    unique('learning_pensa_manifest_project_uq').on(t.projectId, t.id),
    check('learning_pensa_manifest_hash_ck', sql`${t.sha256} ~ '^[a-f0-9]{64}$'`),
  ],
)
export const learningPensaManifestObjects = pensa.table(
  'learning_pensa_manifest_objects',
  {
    projectId: uuid('project_id').notNull(),
    manifestId: uuid('manifest_id').notNull(),
    objectId: uuid('object_id').notNull(),
    sha256: text('sha256').notNull(),
    bytes: bigint('bytes', { mode: 'number' }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.manifestId, t.objectId] }),
    foreignKey({
      name: 'learning_pensa_manifest_object_manifest_fk',
      columns: [t.projectId, t.manifestId],
      foreignColumns: [learningPensaManifests.projectId, learningPensaManifests.id],
    }).onDelete('restrict'),
    foreignKey({
      name: 'learning_pensa_manifest_object_hash_fk',
      columns: [t.objectId, t.projectId, t.sha256, t.bytes],
      foreignColumns: [
        learningPensaObjects.id,
        learningPensaObjects.projectId,
        learningPensaObjects.sha256,
        learningPensaObjects.bytes,
      ],
    }).onDelete('restrict'),
  ],
)
export const learningPensaCheckpoints = pensa.table(
  'learning_pensa_checkpoints',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => learningPensaProjects.id, { onDelete: 'cascade' }),
    revisionId: uuid('revision_id').notNull(),
    manifestId: uuid('manifest_id').notNull(),
    ...subjectColumns(),
    snapshot: jsonb('snapshot').$type<PensaQualifiedCheckpointSnapshot>().notNull(),
    snapshotSha256: text('snapshot_sha256').notNull(),
    status: text('status').$type<'copying' | 'ready' | 'failed'>().notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (t) => [
    owned('learning_pensa_checkpoint_subject_fk', t),
    foreignKey({
      name: 'learning_pensa_checkpoint_revision_fk',
      columns: [t.projectId, t.revisionId],
      foreignColumns: [learningPensaRevisions.projectId, learningPensaRevisions.id],
    }).onDelete('restrict'),
    foreignKey({
      name: 'learning_pensa_checkpoint_manifest_fk',
      columns: [t.projectId, t.manifestId],
      foreignColumns: [learningPensaManifests.projectId, learningPensaManifests.id],
    }).onDelete('restrict'),
  ],
)
export const learningPensaNarrations = pensa.table(
  'learning_pensa_narrations',
  {
    id: text('id').primaryKey(),
    projectId: uuid('project_id').notNull(),
    effectId: uuid('effect_id').notNull(),
    objectId: uuid('object_id'),
    ...subjectColumns(),
    chars: integer('chars').notNull(),
    status: text('status').$type<'generating' | 'ready' | 'failed'>().notNull(),
    leaseId: uuid('lease_id').notNull(),
    leaseUntil: instant('lease_until').notNull(),
  },
  (t) => [
    owned('learning_pensa_narration_subject_fk', t),
    foreignKey({
      name: 'learning_pensa_narration_effect_fk',
      columns: [t.projectId, t.effectId],
      foreignColumns: [learningPensaEffects.projectId, learningPensaEffects.id],
    }).onDelete('restrict'),
    foreignKey({
      name: 'learning_pensa_narration_object_fk',
      columns: [t.objectId, t.projectId],
      foreignColumns: [learningPensaObjects.id, learningPensaObjects.projectId],
    }).onDelete('restrict'),
    check(
      'learning_pensa_narration_chars_ck',
      sql`${t.chars} between 1 and 4000 and ${t.id} ~ '^[a-f0-9]{64}$'`,
    ),
  ],
)
export const learningPensaCleanupJobs = pensa.table(
  'learning_pensa_cleanup_jobs',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id').notNull(),
    effectId: uuid('effect_id').notNull(),
    manifestId: uuid('manifest_id').notNull(),
    ...subjectColumns(),
    notBefore: instant('not_before').notNull(),
    attempts: integer('attempts').notNull(),
    leaseId: uuid('lease_id'),
    leaseUntil: instant('lease_until'),
    completedAt: instant('completed_at'),
    errorCode: text('error_code'),
  },
  (t) => [
    owned('learning_pensa_cleanup_subject_fk', t),
    foreignKey({
      name: 'learning_pensa_cleanup_effect_fk',
      columns: [t.projectId, t.effectId],
      foreignColumns: [learningPensaEffects.projectId, learningPensaEffects.id],
    }).onDelete('restrict'),
    foreignKey({
      name: 'learning_pensa_cleanup_manifest_fk',
      columns: [t.projectId, t.manifestId],
      foreignColumns: [learningPensaManifests.projectId, learningPensaManifests.id],
    }).onDelete('restrict'),
    check(
      'learning_pensa_cleanup_lease_ck',
      sql`${t.attempts}>=0 and ((${t.leaseId} is null)=(${t.leaseUntil} is null))`,
    ),
  ],
)

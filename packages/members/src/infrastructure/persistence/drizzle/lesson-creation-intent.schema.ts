import type { LessonCreationTool } from '@sistemazero/core/creations/lesson-creation-intent'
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
import { creationSubjectGenerations } from './creation-subject-generation.schema'
import { storageOriginKeyColumn } from './storage-origin-key.schema'

const members = pgSchema('members')
/** Separate durable byte admission. Curriculum identifiers are snapshots, never cascading FKs. */
export const lessonCreationIntents = members.table(
  'lesson_creation_intents',
  {
    subjectKind: text('subject_kind').$type<'adult_account' | 'learner_profile'>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    storageOriginKey: storageOriginKeyColumn(),
    authCreatedAt: timestamp('auth_created_at', {
      withTimezone: true,
      precision: 6,
      mode: 'string',
    }).notNull(),
    operationId: uuid('operation_id').notNull(),
    tool: text('tool').$type<LessonCreationTool>().notNull(),
    blockId: uuid('block_id').notNull(),
    revision: integer('revision').notNull(),
    request: jsonb('request').notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    ticket: jsonb('ticket').notNull(),
    ticketHash: varchar('ticket_hash', { length: 64 }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true, precision: 6 }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true, precision: 6 }).notNull(),
    ack: jsonb('ack'),
    ackHash: varchar('ack_hash', { length: 64 }),
    proofHash: varchar('proof_hash', { length: 64 }),
  },
  (t) => [
    primaryKey({
      name: 'lesson_creation_intents_pk',
      columns: [t.subjectKind, t.subjectId, t.operationId],
    }),
    unique('lesson_creation_intents_revision_uq').on(
      t.subjectKind,
      t.subjectId,
      t.tool,
      t.blockId,
      t.revision,
    ),
    unique('lesson_creation_intents_storage_object_origin_uq').on(
      t.subjectKind,
      t.subjectId,
      t.storageOriginKey,
      t.authCreatedAt,
      t.operationId,
      t.tool,
      t.blockId,
      t.revision,
      t.ticketHash,
    ),
    foreignKey({
      name: 'lesson_creation_intents_generation_fk',
      columns: [t.subjectKind, t.subjectId, t.storageOriginKey, t.authCreatedAt],
      foreignColumns: [
        creationSubjectGenerations.subjectKind,
        creationSubjectGenerations.subjectId,
        creationSubjectGenerations.storageOriginKey,
        creationSubjectGenerations.authCreatedAt,
      ],
    }),
    index('lesson_creation_intents_expiry_idx').on(t.expiresAt),
    check(
      'lesson_creation_intents_subject_ck',
      sql`((${t.subjectKind}='adult_account' and ${t.creatorAccountSnapshotId}=${t.subjectId}) or ${t.subjectKind}='learner_profile') is true`,
    ),
    check(
      'lesson_creation_intents_tool_ck',
      sql`(${t.tool}::text in ('lesson-pinta','lesson-studio','lesson-molda','lesson-pensa') and ${t.revision}>0) is true`,
    ),
    check(
      'lesson_creation_intents_window_ck',
      sql`(${t.expiresAt}=${t.acceptedAt}+interval '600 seconds') is true`,
    ),
    check(
      'lesson_creation_intents_record_ck',
      sql`(jsonb_typeof(${t.request})='object' and jsonb_typeof(${t.ticket})='object' and ${t.requestHash} ~ '^[0-9a-f]{64}$' and ${t.ticketHash} ~ '^[0-9a-f]{64}$') is true`,
    ),
    check(
      'lesson_creation_intents_correlation_ck',
      sql`(
    ${t.ticket}->>'protocol'='lesson-creation-intent-v1' and ${t.ticket}->>'operationId'=${t.operationId}::text
    and ${t.ticket}->>'tool'=${t.tool} and ${t.ticket}->>'blockId'=${t.blockId}::text
    and ${t.ticket}->>'revision'=${t.revision}::text and ${t.ticket}->>'requestHash'=${t.requestHash}
    and ${t.ticket}->'curriculum'->>'blockId'=${t.blockId}::text
    and ${t.ticket}->>'generationCreatedAt'=to_char(${t.authCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
    and ${t.ticket}->'identity'->>'kind'=${t.subjectKind}
    and (case when ${t.subjectKind}='adult_account' then ${t.ticket}->'identity'->>'accountId'=${t.subjectId}::text
      else ${t.ticket}->'identity'->>'profileId'=${t.subjectId}::text and (${t.ticket}->'identity'->>'creatorAccountSnapshotId' is not distinct from ${t.creatorAccountSnapshotId}::text)
        and (${t.creatorAccountSnapshotId} is not null or (jsonb_typeof(${t.ticket}->'identity'->'provenance')='object' and ${t.ticket}->'identity'->'provenance'->>'kind'='institution')) end)
    and ${t.request}->>'operationId'=${t.operationId}::text and ${t.request}->>'tool'=${t.tool}
    and ${t.request}->>'blockId'=${t.blockId}::text
  ) is true`,
    ),
    check(
      'lesson_creation_intents_ack_ck',
      sql`((${t.ack} is null and ${t.ackHash} is null and ${t.proofHash} is null) or (${t.ack} is not null and jsonb_typeof(${t.ack})='object' and ${t.ackHash} is not null and ${t.ackHash} ~ '^[0-9a-f]{64}$' and ${t.proofHash} is not null and ${t.proofHash} ~ '^[0-9a-f]{64}$')) is true`,
    ),
  ],
)

/**
 * One inventory/retirement queue for contextual files. No document, request, SID or token.
 * Virada, lote V4: a importação do histórico registra aqui os objetos do rascunho da aula
 * importado (`history_import`, com a admissão e sem bilhete: não há intenção nativa). Sem o
 * `ticket_hash`, a FK da intenção não vale para a linha importada (MATCH SIMPLE). O CHECK e a FK
 * da proveniência entram NOT VALID na custom 0306, como nas seis tabelas canônicas.
 */
export const learningLessonCreationObjects = members.table(
  'learning_lesson_creation_objects',
  {
    id: uuid('id').primaryKey(),
    subjectKind: text('subject_kind').$type<'adult_account' | 'learner_profile'>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    storageOriginKey: storageOriginKeyColumn(),
    authCreatedAt: timestamp('auth_created_at', {
      withTimezone: true,
      precision: 6,
      mode: 'string',
    }).notNull(),
    operationId: uuid('operation_id').notNull(),
    tool: text('tool').$type<LessonCreationTool>().notNull(),
    blockId: uuid('block_id').notNull(),
    revision: integer('revision').notNull(),
    ticketHash: varchar('ticket_hash', { length: 64 }),
    objectKey: varchar('object_key', { length: 1024 }).notNull(),
    role: text('role').$type<'staged' | 'main' | 'part'>().notNull(),
    gzipSha256: varchar('gzip_sha256', { length: 64 }).notNull(),
    bytes: integer('bytes').notNull(),
    notBefore: timestamp('not_before', { withTimezone: true, precision: 6 }).notNull(),
    lockedAt: timestamp('locked_at', { withTimezone: true, precision: 6 }),
    attempts: integer('attempts').notNull().default(0),
    completedAt: timestamp('completed_at', { withTimezone: true, precision: 6 }),
    receiptHash: varchar('receipt_hash', { length: 64 }),
    provenance: text('provenance')
      .$type<'native_intent' | 'history_import' | 'profile_merge'>()
      .notNull()
      .default('native_intent'),
    importAdmissionId: uuid('import_admission_id'),
    /** Lote M: o objeto que a junção do perfil da escola copiou para F. */
    profileMergeRunId: uuid('profile_merge_run_id'),
  },
  (t) => [
    unique('learning_lesson_creation_objects_key_uq').on(t.objectKey),
    foreignKey({
      name: 'lesson_creation_objects_intent_fk',
      columns: [
        t.subjectKind,
        t.subjectId,
        t.storageOriginKey,
        t.authCreatedAt,
        t.operationId,
        t.tool,
        t.blockId,
        t.revision,
        t.ticketHash,
      ],
      foreignColumns: [
        lessonCreationIntents.subjectKind,
        lessonCreationIntents.subjectId,
        lessonCreationIntents.storageOriginKey,
        lessonCreationIntents.authCreatedAt,
        lessonCreationIntents.operationId,
        lessonCreationIntents.tool,
        lessonCreationIntents.blockId,
        lessonCreationIntents.revision,
        lessonCreationIntents.ticketHash,
      ],
    }),
    foreignKey({
      name: 'lesson_creation_objects_generation_fk',
      columns: [t.subjectKind, t.subjectId, t.creatorAccountSnapshotId, t.authCreatedAt],
      foreignColumns: [
        creationSubjectGenerations.subjectKind,
        creationSubjectGenerations.subjectId,
        creationSubjectGenerations.creatorAccountSnapshotId,
        creationSubjectGenerations.authCreatedAt,
      ],
    }),
    index('learning_lesson_creation_objects_due_idx').on(t.notBefore),
    index('learning_lesson_creation_objects_subject_idx').on(
      t.subjectKind,
      t.subjectId,
      t.tool,
      t.blockId,
    ),
    check(
      'lesson_creation_objects_subject_ck',
      sql`((${t.subjectKind}='adult_account' and ${t.creatorAccountSnapshotId}=${t.subjectId}) or ${t.subjectKind}='learner_profile') is true`,
    ),
    check(
      'lesson_creation_objects_metadata_ck',
      sql`(${t.tool}::text in ('lesson-pinta','lesson-studio','lesson-molda','lesson-pensa') and ${t.role} in ('staged','main','part') and (${t.role}<>'staged' or ${t.tool}='lesson-pinta') and (${t.role}<>'part' or ${t.tool}='lesson-studio') and ${t.revision}>0 and ${t.bytes}>0 and ${t.bytes}<=41943040 and ${t.attempts}>=0 and ${t.gzipSha256} ~ '^[0-9a-f]{64}$' and (${t.ticketHash} is null or ${t.ticketHash} ~ '^[0-9a-f]{64}$')) is true`,
    ),
    check(
      'lesson_creation_objects_key_ck',
      sql`(${t.objectKey} ~ (
    '^subject-lesson-creations/v1/' || ${t.subjectKind} || '/' || replace(to_char(${t.authCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),'.','[.]') ||
    '/creations/' || case when ${t.subjectKind}='adult_account' then 'adult/' else '' end || ${t.subjectId}::text || '/' || ${t.tool} || '/' || ${t.blockId}::text || '/' ||
    case when ${t.role}='part' then 'parts/[0-9a-f]{64}[.]' || ${t.revision}::text || '[.]gz$'
      when ${t.role}='staged' then ${t.revision}::text || '[.]upload[.]gz$' else ${t.revision}::text || '[.]json[.]gz$' end
  )) is true`,
    ),
    check(
      'lesson_creation_objects_completion_ck',
      sql`((${t.completedAt} is null and ${t.receiptHash} is null) or (${t.completedAt} is not null and ${t.receiptHash} is not null and ${t.receiptHash} ~ '^[0-9a-f]{64}$' and ${t.attempts}>0)) is true`,
    ),
  ],
)

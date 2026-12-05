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

/** Aceite privado de bytes numerados; nenhum SID/JWT, lease de worker ou documento completo. */
export const numberedCreationIntents = pgSchema('members').table(
  'numbered_creation_intents',
  {
    subjectKind: text('subject_kind').$type<'adult_account' | 'learner_profile'>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id').notNull(),
    storageOriginKey: storageOriginKeyColumn(),
    authCreatedAt: timestamp('auth_created_at', {
      withTimezone: true,
      precision: 6,
      mode: 'string',
    }).notNull(),
    operationId: uuid('operation_id').notNull(),
    tool: text('tool').$type<'pinta' | 'molda'>().notNull(),
    itemId: varchar('item_id', { length: 64 }).notNull(),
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
      name: 'numbered_creation_intents_pk',
      columns: [t.subjectKind, t.subjectId, t.operationId],
    }),
    unique('numbered_creation_intents_revision_uq').on(
      t.subjectKind,
      t.subjectId,
      t.tool,
      t.itemId,
      t.revision,
    ),
    foreignKey({
      name: 'numbered_creation_intents_generation_fk',
      columns: [t.subjectKind, t.subjectId, t.creatorAccountSnapshotId, t.authCreatedAt],
      foreignColumns: [
        creationSubjectGenerations.subjectKind,
        creationSubjectGenerations.subjectId,
        creationSubjectGenerations.creatorAccountSnapshotId,
        creationSubjectGenerations.authCreatedAt,
      ],
    }),
    index('numbered_creation_intents_expiry_idx').on(t.expiresAt),
    check(
      'numbered_creation_intents_subject_ck',
      sql`((${t.subjectKind}='adult_account' and ${t.creatorAccountSnapshotId}=${t.subjectId}) or ${t.subjectKind}='learner_profile') is true`,
    ),
    check(
      'numbered_creation_intents_tool_ck',
      sql`${t.tool} in ('pinta','molda') and ${t.revision}>0`,
    ),
    check(
      'numbered_creation_intents_window_ck',
      sql`${t.expiresAt}=${t.acceptedAt}+interval '600 seconds'`,
    ),
    check(
      'numbered_creation_intents_record_ck',
      sql`(jsonb_typeof(${t.request})='object' and jsonb_typeof(${t.ticket})='object' and ${t.requestHash} ~ '^[0-9a-f]{64}$' and ${t.ticketHash} ~ '^[0-9a-f]{64}$') is true`,
    ),
    check(
      'numbered_creation_intents_ack_ck',
      sql`((${t.ack} is null and ${t.ackHash} is null and ${t.proofHash} is null) or (${t.ack} is not null and jsonb_typeof(${t.ack})='object' and ${t.ackHash} is not null and ${t.ackHash} ~ '^[0-9a-f]{64}$' and ${t.proofHash} is not null and ${t.proofHash} ~ '^[0-9a-f]{64}$')) is true`,
    ),
  ],
)

import type { LearningSubject } from '@sistemazero/core/learning-identity'
import { sql } from 'drizzle-orm'
import {
  check,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'

const members = pgSchema('members')

/** Âncora factual retida contra reuso de UUID. Não é a hora da materialização do perfil local. */
export const creationSubjectGenerations = members.table(
  'creation_subject_generations',
  {
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id').notNull(),
    authCreatedAt: timestamp('auth_created_at', {
      withTimezone: true,
      precision: 6,
      mode: 'string',
    }).notNull(),
    generationHash: varchar('generation_hash', { length: 64 }).notNull(),
    sourceFrameSha256: varchar('source_frame_sha256', { length: 64 }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    primaryKey({ name: 'creation_subject_generations_pk', columns: [t.subjectKind, t.subjectId] }),
    unique('creation_subject_generations_origin_uq').on(
      t.subjectKind,
      t.subjectId,
      t.creatorAccountSnapshotId,
    ),
    unique('creation_subject_generations_provenance_uq').on(
      t.subjectKind,
      t.subjectId,
      t.creatorAccountSnapshotId,
      t.authCreatedAt,
    ),
    check(
      'creation_subject_generations_kind_check',
      sql`((${t.subjectKind}='adult_account' and ${t.creatorAccountSnapshotId}=${t.subjectId}) or ${t.subjectKind}='learner_profile') is true`,
    ),
    check(
      'creation_subject_generations_hash_check',
      sql`(${t.generationHash}=encode(sha256(convert_to(jsonb_build_array(
      'creation-subject-generation-v1',${t.subjectKind},${t.subjectId},${t.creatorAccountSnapshotId},
      to_char(${t.authCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
    )::text,'UTF8')),'hex') and ${t.sourceFrameSha256} ~ '^[0-9a-f]{64}$') is true`,
    ),
  ],
)

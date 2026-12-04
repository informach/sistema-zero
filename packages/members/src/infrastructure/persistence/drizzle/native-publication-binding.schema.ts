import type { StoredPublicationBindingV2 } from '@sistemazero/core/multiplayer'
import { sql } from 'drizzle-orm'
import {
  bigint,
  check,
  index,
  jsonb,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'

/** Additive ledger. No inferred migration of historical account/profile bindings. */
export const nativeStudioPublicationBindings = pgSchema('members').table(
  'studio_publication_subject_bindings',
  {
    publicationId: uuid('publication_id').notNull(),
    revision: text('revision').notNull(),
    subjectKind: text('subject_kind', { enum: ['adult_account', 'learner_profile'] }).notNull(),
    subjectId: uuid('subject_id').notNull(),
    subjectGenerationCreatedAt: text('subject_generation_created_at').notNull(),
    ownershipVersion: bigint('ownership_version', { mode: 'number' }).notNull(),
    receiptId: uuid('receipt_id').notNull(),
    receiptHash: text('receipt_hash').notNull(),
    receipt: jsonb('receipt').$type<StoredPublicationBindingV2>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.publicationId, t.revision] }),
    unique('studio_subject_binding_receipt_uq').on(t.receiptId),
    unique('studio_subject_binding_version_uq').on(t.publicationId, t.ownershipVersion),
    index('studio_subject_binding_author_idx').on(t.subjectKind, t.subjectId, t.publicationId),
    check(
      'studio_subject_binding_namespace_ck',
      sql`${t.subjectKind} in ('adult_account','learner_profile')`,
    ),
    check(
      'studio_subject_binding_version_ck',
      sql`${t.ownershipVersion} between 1 and 9007199254740991`,
    ),
    check(
      'studio_subject_binding_hashes_ck',
      sql`${t.revision} ~ '^[a-f0-9]{64}$' and ${t.receiptHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      'studio_subject_binding_generation_ck',
      sql`${t.subjectGenerationCreatedAt} ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{6}Z$'`,
    ),
    check(
      'studio_subject_binding_receipt_ck',
      sql`(jsonb_typeof(${t.receipt})='object' and ${t.receipt}->>'version'='2' and octet_length(${t.receipt}::text)<=16384) is true`,
    ),
  ],
)

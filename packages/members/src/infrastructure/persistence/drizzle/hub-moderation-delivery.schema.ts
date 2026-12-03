import type { HubModerationDeliveryReceipt } from '@sistemazero/core/hub-moderation-delivery'
import { sql } from 'drizzle-orm'
import { check, index, jsonb, pgSchema, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core'

/** Recibo mínimo do efeito aceito. Nenhum texto de recado, e-mail, SID ou JWT. */
export const hubModerationDeliveryReceipts = pgSchema('members').table(
  'hub_moderation_delivery_receipts',
  {
    deliveryId: uuid('delivery_id').primaryKey(),
    payloadHash: varchar('payload_hash', { length: 64 }).notNull(),
    sourceHash: varchar('source_hash', { length: 64 }).notNull(),
    subjectKind: text('subject_kind').$type<'learner_profile'>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id').notNull(),
    subjectCreatedAt: text('subject_created_at').notNull(),
    receipt: jsonb('receipt').$type<HubModerationDeliveryReceipt>().notNull(),
    receiptHash: varchar('receipt_hash', { length: 64 }).notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    index('hub_moderation_receipts_subject_idx').on(t.subjectKind, t.subjectId),
    check(
      'hub_moderation_receipts_subject_ck',
      sql`${t.subjectKind}='learner_profile' and ${t.subjectCreatedAt} ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\\.[0-9]{6}Z$'`,
    ),
    check(
      'hub_moderation_receipts_hash_ck',
      sql`${t.payloadHash} ~ '^[a-f0-9]{64}$' and ${t.sourceHash} ~ '^[a-f0-9]{64}$' and ${t.receiptHash} ~ '^[a-f0-9]{64}$'`,
    ),
  ],
)

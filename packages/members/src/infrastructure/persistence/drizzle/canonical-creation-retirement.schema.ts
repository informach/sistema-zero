import { sql } from 'drizzle-orm'
import {
  check,
  index,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'

const members = pgSchema('members')
/** Confirmação mínima de remoção externa. Não contém endereço bruto, conteúdo, SID ou JWT. */
export const canonicalCreationRetirementReceipts = members.table(
  'canonical_creation_retirement_receipts',
  {
    tool: text('tool').$type<'pinta' | 'studio' | 'molda'>().notNull(),
    jobId: uuid('job_id').notNull(),
    subjectKind: text('subject_kind').$type<'adult_account' | 'learner_profile'>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id').notNull(),
    objectKeySha256: varchar('object_key_sha256', { length: 64 }).notNull(),
    intentSha256: varchar('intent_sha256', { length: 64 }).notNull(),
    receiptSha256: varchar('receipt_sha256', { length: 64 }).notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.tool, t.jobId] }),
    index('canonical_retirement_receipts_subject_idx').on(t.subjectKind, t.subjectId),
    check('canonical_retirement_receipts_tool_ck', sql`${t.tool} in ('pinta','studio','molda')`),
    check(
      'canonical_retirement_receipts_subject_ck',
      sql`(${t.subjectKind}='adult_account' and ${t.creatorAccountSnapshotId}=${t.subjectId}) or ${t.subjectKind}='learner_profile'`,
    ),
    check(
      'canonical_retirement_receipts_hash_ck',
      sql`${t.objectKeySha256} ~ '^[a-f0-9]{64}$' and ${t.intentSha256} ~ '^[a-f0-9]{64}$' and ${t.receiptSha256} ~ '^[a-f0-9]{64}$'`,
    ),
  ],
)

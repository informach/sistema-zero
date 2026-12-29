import { sql } from 'drizzle-orm'
import {
  check,
  index,
  jsonb,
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
    tool: text('tool').$type<'pinta' | 'studio' | 'molda' | 'sonora'>().notNull(),
    jobId: uuid('job_id').notNull(),
    subjectKind: text('subject_kind').$type<'adult_account' | 'learner_profile'>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    subjectIdentity:
      jsonb('subject_identity').$type<
        import('@sistemazero/core/learning-identity').LearningStorageIdentity
      >(),
    objectKeySha256: varchar('object_key_sha256', { length: 64 }).notNull(),
    intentSha256: varchar('intent_sha256', { length: 64 }).notNull(),
    receiptSha256: varchar('receipt_sha256', { length: 64 }).notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.tool, t.jobId] }),
    index('canonical_retirement_receipts_subject_idx').on(t.subjectKind, t.subjectId),
    check(
      'canonical_retirement_receipts_tool_ck',
      sql`${t.tool} in ('pinta','studio','molda','sonora')`,
    ),
    check(
      'canonical_retirement_receipts_subject_ck',
      sql`((${t.subjectKind}='adult_account' and ${t.creatorAccountSnapshotId} is not null and ${t.creatorAccountSnapshotId}=${t.subjectId} and ${t.subjectIdentity} is null) or (${t.subjectKind}='learner_profile' and ((${t.creatorAccountSnapshotId} is not null and ${t.subjectIdentity} is null) or (${t.creatorAccountSnapshotId} is null and ${t.subjectIdentity} is not null and jsonb_typeof(${t.subjectIdentity})='object' and ${t.subjectIdentity}->>'kind'='learner_profile' and ${t.subjectIdentity}->>'profileId'=${t.subjectId}::text and ${t.subjectIdentity}->'creatorAccountSnapshotId'='null'::jsonb and ${t.subjectIdentity}->'provenance'->>'kind'='institution' and ${t.subjectIdentity}->'provenance'->>'institutionId' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' and ${t.subjectIdentity}->'provenance'->>'registrationId' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')))) is true`,
    ),
    check(
      'canonical_retirement_receipts_hash_ck',
      sql`${t.objectKeySha256} ~ '^[a-f0-9]{64}$' and ${t.intentSha256} ~ '^[a-f0-9]{64}$' and ${t.receiptSha256} ~ '^[a-f0-9]{64}$'`,
    ),
  ],
)

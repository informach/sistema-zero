import { sql } from 'drizzle-orm'
import { check, index, pgSchema, text, timestamp, uuid } from 'drizzle-orm/pg-core'

const hub = pgSchema('hub')
/** Sem credenciais ou nome. Imutável no fluxo de aceite; exclusão privada remove o recibo. */
export const communityAgreementReceipts = hub.table(
  'community_agreement_receipts',
  {
    operationId: uuid('operation_id').primaryKey(),
    subjectKind: text('subject_kind').$type<'adult_account'>().notNull(),
    accountId: uuid('account_id').notNull(),
    authCreatedAtUTC6: text('auth_created_at_utc6').notNull(),
    version: text('version').notNull(),
    documentHash: text('document_hash').notNull(),
    requestHash: text('request_hash').notNull(),
    receiptHash: text('receipt_hash').notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    index('community_agreement_subject_idx').on(t.accountId, t.authCreatedAtUTC6, t.version),
    check('community_agreement_adult_ck', sql`${t.subjectKind}='adult_account'`),
    check(
      'community_agreement_generation_ck',
      sql`${t.authCreatedAtUTC6} ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{6}Z$' and isfinite(${t.authCreatedAtUTC6}::timestamptz)`,
    ),
    check(
      'community_agreement_hashes_ck',
      sql`${t.documentHash} ~ '^[0-9a-f]{64}$' and ${t.requestHash} ~ '^[0-9a-f]{64}$' and ${t.receiptHash} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      'community_agreement_date_ck',
      sql`isfinite(${t.acceptedAt}) and ${t.acceptedAt} >= ${t.authCreatedAtUTC6}::timestamptz`,
    ),
    check('community_agreement_version_ck', sql`length(${t.version}) between 1 and 120`),
  ],
)

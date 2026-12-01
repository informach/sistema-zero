import type { FinancialSourceSnapshot } from '@sistemazero/core/commerce'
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
import { hostingInbox } from './hosting-schema'

const members = pgSchema('members')
/** Local projection of Payments evidence. This table never creates financial truth or an Auth owner. */
export const financialEntitlementSourceHeads = members.table(
  'financial_entitlement_source_heads',
  {
    sourceKind: text('source_kind').$type<'payment' | 'subscription'>().notNull(),
    sourceId: uuid('source_id').notNull(),
    accountId: uuid('account_id').notNull(),
    consumerId: text('consumer_id').notNull(),
    sourceVersion: bigint('source_version', { mode: 'number' }).notNull(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => hostingInbox.eventId),
    snapshotHash: text('snapshot_hash').notNull(),
    inputHash: text('input_hash').notNull(),
    contractHash: text('contract_hash').notNull(),
    snapshot: jsonb('snapshot').$type<FinancialSourceSnapshot>().notNull(),
    sourceObservedAt: timestamp('source_observed_at', { withTimezone: true }).notNull(),
    deletionFencedAt: timestamp('deletion_fenced_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.sourceKind, t.sourceId] }),
    unique('financial_entitlement_source_current_proof_uq').on(
      t.sourceKind,
      t.sourceId,
      t.sourceVersion,
      t.inputHash,
    ),
    index('financial_entitlement_source_account_idx').on(t.accountId),
    check(
      'financial_entitlement_source_identity',
      sql`${t.sourceKind} in ('payment','subscription') and length(${t.consumerId}) between 1 and 1024 and ${t.sourceVersion} between 1 and 9007199254740991`,
    ),
    check(
      'financial_entitlement_source_hashes',
      sql`${t.snapshotHash} ~ '^[a-f0-9]{64}$' and ${t.inputHash} ~ '^[a-f0-9]{64}$' and ${t.contractHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      'financial_entitlement_source_snapshot',
      sql`(jsonb_typeof(${t.snapshot})='object' and ${t.snapshot}->'version'='1'::jsonb and octet_length(${t.snapshot}::text)<=3145728) is true`,
    ),
    check(
      'financial_entitlement_source_dates',
      sql`isfinite(${t.sourceObservedAt}) and isfinite(${t.createdAt}) and isfinite(${t.updatedAt}) and (${t.deletionFencedAt} is null or isfinite(${t.deletionFencedAt}))`,
    ),
  ],
)

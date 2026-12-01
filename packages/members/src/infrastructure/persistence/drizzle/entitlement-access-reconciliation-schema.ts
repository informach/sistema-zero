import { sql } from 'drizzle-orm'
import {
  bigint,
  check,
  foreignKey,
  index,
  integer,
  pgSchema,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import type { EntitlementStatus } from '../../../domain/entitlement/entitlement.status'
import { entitlementAccessHeads } from './entitlement-access-head-schema'
import { entitlements } from './schema'

const members = pgSchema('members'),
  instant = (name: string) => timestamp(name, { withTimezone: true })

/** Current observed physical state. Neither permission history nor a source of authority. */
export const entitlementAccessReconciliations = members.table(
  'entitlement_access_reconciliations',
  {
    entitlementId: uuid('entitlement_id').primaryKey(),
    recordVersion: integer('record_version').notNull(),
    accountId: uuid('account_id').notNull(),
    productId: uuid('product_id').notNull(),
    sourceKind: text('source_kind').$type<'payment' | 'subscription'>().notNull(),
    sourceId: uuid('source_id').notNull(),
    entitlementVersion: integer('entitlement_version').notNull(),
    status: text('status').$type<EntitlementStatus>().notNull(),
    expiresAt: instant('expires_at'),
    revokedAt: instant('revoked_at'),
    originalSnapshotHash: text('original_snapshot_hash').notNull(),
    accessRevision: bigint('access_revision', { mode: 'number' }).notNull(),
    accessSnapshotHash: text('access_snapshot_hash').notNull(),
    stateHash: text('state_hash').notNull(),
    recordedAt: instant('recorded_at').notNull(),
  },
  (t) => [
    foreignKey({
      name: 'entitlement_access_reconciliation_entitlement_fk',
      columns: [t.entitlementId],
      foreignColumns: [entitlements.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'entitlement_access_reconciliation_head_fk',
      columns: [t.entitlementId, t.accessRevision, t.accessSnapshotHash],
      foreignColumns: [
        entitlementAccessHeads.entitlementId,
        entitlementAccessHeads.revision,
        entitlementAccessHeads.snapshotHash,
      ],
    }),
    index('entitlement_access_reconciliation_account_idx').on(t.accountId, t.entitlementId),
    check(
      'entitlement_access_reconciliation_state',
      sql`(${t.recordVersion}=1 and ${t.sourceKind} in ('payment','subscription') and ${t.status} in ('active','revoked','expired','pending') and ${t.entitlementVersion}>=0 and ${t.accessRevision} between 1 and 9007199254740991) is true`,
    ),
    check(
      'entitlement_access_reconciliation_hashes',
      sql`(${t.originalSnapshotHash} ~ '^[a-f0-9]{64}$' and ${t.accessSnapshotHash} ~ '^[a-f0-9]{64}$' and ${t.stateHash} ~ '^[a-f0-9]{64}$') is true`,
    ),
    check(
      'entitlement_access_reconciliation_dates',
      sql`isfinite(${t.recordedAt}) and ${t.recordedAt}>='0100-01-01'::timestamptz and ${t.recordedAt}<'10000-01-01'::timestamptz and date_trunc('milliseconds',${t.recordedAt})=${t.recordedAt}
    and (${t.expiresAt} is null or (isfinite(${t.expiresAt}) and ${t.expiresAt}>='0100-01-01'::timestamptz and ${t.expiresAt}<'10000-01-01'::timestamptz and date_trunc('milliseconds',${t.expiresAt})=${t.expiresAt}))
    and (${t.revokedAt} is null or (isfinite(${t.revokedAt}) and ${t.revokedAt}>='0100-01-01'::timestamptz and ${t.revokedAt}<'10000-01-01'::timestamptz and date_trunc('milliseconds',${t.revokedAt})=${t.revokedAt}))`,
    ),
  ],
)

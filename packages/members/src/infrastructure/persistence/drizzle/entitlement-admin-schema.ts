import { sql } from 'drizzle-orm'
import { check, index, integer, pgSchema, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core'
import type {
  EntitlementSourceKind,
  EntitlementStatus,
} from '../../../domain/entitlement/entitlement.status'
import type { EntitlementAction } from '../../../domain/ports/entitlement-admin-transaction.port'

const members = pgSchema('members')
/** Explicit admin provenance. ownerId is the stored entitlement owner, not a fabricated Auth account. */
export const entitlementAdminActions = members.table(
  'entitlement_admin_actions',
  {
    id: uuid('id').primaryKey(),
    recordVersion: integer('record_version').notNull().default(1),
    entitlementId: uuid('entitlement_id').notNull(),
    ownerId: uuid('owner_id').notNull(),
    actorId: uuid('actor_id').notNull(),
    productId: uuid('product_id').notNull(),
    sourceKind: text('source_kind').$type<EntitlementSourceKind>().notNull(),
    sourceId: text('source_id').notNull(),
    previousVersion: integer('previous_version').notNull(),
    resultingVersion: integer('resulting_version').notNull(),
    action: text('action').$type<EntitlementAction>().notNull(),
    effectiveAt: timestamp('effective_at', { withTimezone: true }).notNull(),
    requestedExpiresAt: timestamp('requested_expires_at', { withTimezone: true }),
    previousStatus: text('previous_status').$type<EntitlementStatus>().notNull(),
    previousExpiresAt: timestamp('previous_expires_at', { withTimezone: true }),
    previousRevokedAt: timestamp('previous_revoked_at', { withTimezone: true }),
    resultingStatus: text('resulting_status').$type<EntitlementStatus>().notNull(),
    resultingExpiresAt: timestamp('resulting_expires_at', { withTimezone: true }),
    resultingRevokedAt: timestamp('resulting_revoked_at', { withTimezone: true }),
    snapshotHash: text('snapshot_hash').notNull(),
    payloadHash: text('payload_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    unique('entitlement_admin_action_version_uq').on(t.entitlementId, t.resultingVersion),
    check('entitlement_admin_action_record_version', sql`${t.recordVersion} in (1,2)`),
    index('entitlement_admin_action_owner_idx').on(t.ownerId, t.effectiveAt),
    index('entitlement_admin_action_source_idx').on(t.sourceKind, t.sourceId),
    check(
      'entitlement_admin_action_identity',
      sql`${t.sourceKind} in ('payment','subscription','manual') and length(${t.sourceId}) between 1 and 4096 and ${t.action} in ('revoke','expire','extend')`,
    ),
    check(
      'entitlement_admin_action_versions',
      sql`${t.previousVersion} >= 0 and ${t.resultingVersion}::bigint=${t.previousVersion}::bigint+1`,
    ),
    check(
      'entitlement_admin_action_status',
      sql`${t.previousStatus} in ('active','revoked','expired','pending') and ${t.resultingStatus} in ('active','revoked','expired','pending')`,
    ),
    check(
      'entitlement_admin_action_hashes',
      sql`${t.snapshotHash} ~ '^[a-f0-9]{64}$' and ${t.payloadHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      'entitlement_admin_action_dates',
      sql`isfinite(${t.effectiveAt}) and isfinite(${t.createdAt}) and (${t.previousExpiresAt} is null or isfinite(${t.previousExpiresAt})) and (${t.previousRevokedAt} is null or isfinite(${t.previousRevokedAt})) and (${t.resultingExpiresAt} is null or isfinite(${t.resultingExpiresAt})) and (${t.resultingRevokedAt} is null or isfinite(${t.resultingRevokedAt}))`,
    ),
  ],
)

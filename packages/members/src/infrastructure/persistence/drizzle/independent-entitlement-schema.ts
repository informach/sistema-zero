import { sql } from 'drizzle-orm'
import {
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'
import type { EntitlementStatus } from '../../../domain/entitlement/entitlement.status'
import type { IndependentEntitlementGrantRecord } from '../../../domain/entitlement/independent-entitlement-grant'
import { entitlementAccessDefinitions } from './entitlement-access-schema'
import { entitlements } from './schema'

const members = pgSchema('members'),
  instant = (name: string) => timestamp(name, { withTimezone: true })

/** Native authenticated command receipt. It is independent of financial source heads and grants
 * no hosting. Historical provenance cannot be manufactured by copying a currently active row. */
export const independentEntitlementGrants = members.table(
  'independent_entitlement_grants',
  {
    entitlementId: uuid('entitlement_id').primaryKey(),
    accountId: uuid('account_id').notNull(),
    recordHash: text('record_hash').notNull(),
    record: jsonb('record').$type<IndependentEntitlementGrantRecord>().notNull(),
    recordedAt: instant('recorded_at').notNull(),
  },
  (t) => [
    foreignKey({
      name: 'independent_grant_entitlement_fk',
      columns: [t.entitlementId],
      foreignColumns: [entitlements.id],
    }).onDelete('cascade'),
    unique('independent_grant_identity_uq').on(t.entitlementId, t.recordHash),
    index('independent_grant_owner_idx').on(t.accountId, t.entitlementId),
    check('independent_grant_hash', sql`${t.recordHash} ~ '^[a-f0-9]{64}$'`),
    check(
      'independent_grant_body',
      sql`(jsonb_typeof(${t.record})='object' and ${t.record}->'version'='1'::jsonb and octet_length(${t.record}::text)<=32768) is true`,
    ),
    check(
      'independent_grant_date',
      sql`isfinite(${t.recordedAt}) and ${t.recordedAt}>='0100-01-01'::timestamptz and ${t.recordedAt}<'10000-01-01'::timestamptz and date_trunc('milliseconds',${t.recordedAt})=${t.recordedAt}`,
    ),
  ],
)

/** Derived current permission, separately proving the original receipt, Admin revision and
 * physical CAS. Original receipt plus immutable Admin ledger retains the authority history. */
export const independentEntitlementAccessHeads = members.table(
  'independent_entitlement_access_heads',
  {
    entitlementId: uuid('entitlement_id').primaryKey(),
    accountId: uuid('account_id').notNull(),
    grantHash: text('grant_hash').notNull(),
    definitionHash: text('definition_hash').notNull(),
    normalizerVersion: integer('normalizer_version').notNull(),
    normalizerHash: text('normalizer_hash').notNull(),
    adminVersion: integer('admin_version').notNull(),
    entitlementVersion: integer('entitlement_version').notNull(),
    status: text('status').$type<EntitlementStatus>().notNull(),
    expiresAt: instant('expires_at'),
    revokedAt: instant('revoked_at'),
    normalizedAt: instant('normalized_at').notNull(),
  },
  (t) => [
    foreignKey({
      name: 'independent_access_original_fk',
      columns: [t.entitlementId, t.grantHash],
      foreignColumns: [
        independentEntitlementGrants.entitlementId,
        independentEntitlementGrants.recordHash,
      ],
    }).onDelete('cascade'),
    foreignKey({
      name: 'independent_access_definition_fk',
      columns: [t.definitionHash],
      foreignColumns: [entitlementAccessDefinitions.definitionHash],
    }),
    index('independent_access_owner_idx').on(t.accountId, t.entitlementId),
    check(
      'independent_access_versions',
      sql`(${t.normalizerVersion}>=1 and ${t.adminVersion}>=0 and ${t.entitlementVersion}>=${t.adminVersion} and ${t.status} in ('active','revoked','expired','pending')) is true`,
    ),
    check(
      'independent_access_hashes',
      sql`(${t.grantHash} ~ '^[a-f0-9]{64}$' and ${t.definitionHash} ~ '^[a-f0-9]{64}$' and ${t.normalizerHash} ~ '^[a-f0-9]{64}$') is true`,
    ),
    check(
      'independent_access_dates',
      sql`isfinite(${t.normalizedAt}) and ${t.normalizedAt}>='0100-01-01'::timestamptz and ${t.normalizedAt}<'10000-01-01'::timestamptz and date_trunc('milliseconds',${t.normalizedAt})=${t.normalizedAt}
    and (${t.expiresAt} is null or (isfinite(${t.expiresAt}) and ${t.expiresAt}>='0100-01-01'::timestamptz and ${t.expiresAt}<'10000-01-01'::timestamptz and date_trunc('milliseconds',${t.expiresAt})=${t.expiresAt}))
    and (${t.revokedAt} is null or (isfinite(${t.revokedAt}) and ${t.revokedAt}>='0100-01-01'::timestamptz and ${t.revokedAt}<'10000-01-01'::timestamptz and date_trunc('milliseconds',${t.revokedAt})=${t.revokedAt}))`,
    ),
  ],
)

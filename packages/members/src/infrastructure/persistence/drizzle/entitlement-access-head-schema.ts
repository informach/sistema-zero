import { sql } from 'drizzle-orm'
import {
  type AnyPgColumn,
  bigint,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'
import type { EntitlementAccessSnapshot } from '../../../domain/entitlement/entitlement-access-state'
import { entitlementAccessDefinitions } from './entitlement-access-schema'
import { financialEntitlementSourceHeads } from './financial-source-schema'
import { entitlements } from './schema'

const members = pgSchema('members')
function proofColumns() {
  return {
    entitlementId: uuid('entitlement_id').notNull(),
    revision: bigint('revision', { mode: 'number' }).notNull(),
    eventId: uuid('event_id').notNull(),
    accountId: uuid('account_id').notNull(),
    productId: uuid('product_id').notNull(),
    sourceKind: text('source_kind').$type<'payment' | 'subscription'>().notNull(),
    sourceId: uuid('source_id').notNull(),
    financialVersion: bigint('financial_version', { mode: 'number' }).notNull(),
    financialInputHash: text('financial_input_hash').notNull(),
    originalSnapshotHash: text('original_snapshot_hash').notNull(),
    contractHash: text('contract_hash').notNull(),
    bindingHash: text('binding_hash').notNull(),
    dependencyHash: text('dependency_hash').notNull(),
    contentHash: text('content_hash').notNull(),
    snapshotHash: text('snapshot_hash').notNull(),
    licensedDefinitionHash: text('licensed_definition_hash')
      .notNull()
      .references(() => entitlementAccessDefinitions.definitionHash),
    manualDefinitionHash: text('manual_definition_hash').references(
      () => entitlementAccessDefinitions.definitionHash,
    ),
    adminVersion: bigint('admin_version', { mode: 'number' }),
    coursePolicyVersion: bigint('course_policy_version', { mode: 'number' }),
    normalizerVersion: integer('normalizer_version').notNull(),
    normalizerHash: text('normalizer_hash').notNull(),
  }
}
type ProofColumns = ReturnType<typeof proofColumns>
function proofChecks(t: { [K in keyof ProofColumns]: AnyPgColumn }, prefix: string) {
  return [
    check(
      `${prefix}_versions`,
      sql`${t.revision} between 1 and 9007199254740991 and ${t.financialVersion} between 1 and 9007199254740991 and (${t.adminVersion} is null or ${t.adminVersion} between 0 and 9007199254740991) and (${t.coursePolicyVersion} is null or ${t.coursePolicyVersion} between 0 and 9007199254740991) and ${t.normalizerVersion}>0`,
    ),
    check(`${prefix}_identity`, sql`${t.sourceKind} in ('payment','subscription')`),
    check(
      `${prefix}_hashes`,
      sql`${t.financialInputHash} ~ '^[a-f0-9]{64}$' and ${t.originalSnapshotHash} ~ '^[a-f0-9]{64}$' and ${t.contractHash} ~ '^[a-f0-9]{64}$' and ${t.bindingHash} ~ '^[a-f0-9]{64}$' and ${t.dependencyHash} ~ '^[a-f0-9]{64}$' and ${t.contentHash} ~ '^[a-f0-9]{64}$' and ${t.snapshotHash} ~ '^[a-f0-9]{64}$' and ${t.normalizerHash} ~ '^[a-f0-9]{64}$'`,
    ),
  ]
}

/** Retained proof history, without a foreign key to a mutable financial head or deleted entitlement. */
export const entitlementAccessSnapshots = members.table(
  'entitlement_access_snapshots',
  {
    ...proofColumns(),
    snapshot: jsonb('snapshot').$type<EntitlementAccessSnapshot>().notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.entitlementId, t.revision] }),
    unique('entitlement_access_snapshot_event_uq').on(t.eventId),
    unique('entitlement_access_snapshot_proof_uq').on(t.entitlementId, t.revision, t.snapshotHash),
    index('entitlement_access_snapshot_account_idx').on(t.accountId, t.recordedAt),
    ...proofChecks(t, 'entitlement_access_snapshot'),
    check(
      'entitlement_access_snapshot_body',
      sql`(jsonb_typeof(${t.snapshot})='object' and octet_length(${t.snapshot}::text)<=16384 and ${t.snapshot}->'version'='1'::jsonb and ${t.snapshot}->'revision'=to_jsonb(${t.revision}) and ${t.snapshot}->>'eventId'=${t.eventId}::text and ${t.snapshot}->>'snapshotHash'=${t.snapshotHash}) is true`,
    ),
    check(
      'entitlement_access_snapshot_date',
      sql`isfinite(${t.recordedAt}) and ${t.recordedAt}>='0100-01-01'::timestamptz and ${t.recordedAt}<'10000-01-01'::timestamptz`,
    ),
  ],
)

/** Read projection; original entitlement dates remain the writer's receipt. */
export const entitlementAccessHeads = members.table(
  'entitlement_access_heads',
  {
    ...proofColumns(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.entitlementId] }),
    unique('entitlement_access_head_proof_uq').on(t.entitlementId, t.revision, t.snapshotHash),
    foreignKey({
      name: 'entitlement_access_head_entitlement_fk',
      columns: [t.entitlementId],
      foreignColumns: [entitlements.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'entitlement_access_head_snapshot_fk',
      columns: [t.entitlementId, t.revision, t.snapshotHash],
      foreignColumns: [
        entitlementAccessSnapshots.entitlementId,
        entitlementAccessSnapshots.revision,
        entitlementAccessSnapshots.snapshotHash,
      ],
    }),
    foreignKey({
      name: 'entitlement_access_head_current_financial_fk',
      columns: [t.sourceKind, t.sourceId, t.financialVersion, t.financialInputHash],
      foreignColumns: [
        financialEntitlementSourceHeads.sourceKind,
        financialEntitlementSourceHeads.sourceId,
        financialEntitlementSourceHeads.sourceVersion,
        financialEntitlementSourceHeads.inputHash,
      ],
    }),
    index('entitlement_access_head_account_idx').on(t.accountId, t.entitlementId),
    index('entitlement_access_head_source_idx').on(t.sourceKind, t.sourceId),
    ...proofChecks(t, 'entitlement_access_head'),
    check(
      'entitlement_access_head_dates',
      sql`isfinite(${t.createdAt}) and isfinite(${t.updatedAt}) and ${t.createdAt}>='0100-01-01'::timestamptz and ${t.updatedAt}<'10000-01-01'::timestamptz and ${t.updatedAt}>=${t.createdAt}`,
    ),
  ],
)

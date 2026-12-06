import type { AdultRemovalPeerRecord } from '@sistemazero/core/account-removal/peer'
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

const members = pgSchema('members')
const at = (name: string) => timestamp(name, { withTimezone: true, precision: 6 })

/** Private cleanup has its own queue. Old UGC workers cannot claim or finalize these rows. */
export const activityDemoPrivateOperations = members.table(
  'activity_demo_private_operations',
  {
    id: uuid('id').primaryKey(),
    accountId: uuid('account_id'),
    kind: text('kind')
      .$type<'emission_cut' | 'adult_removal' | 'legacy_account' | 'retention'>()
      .notNull(),
    requestHash: text('request_hash').notNull(),
    manifestHash: text('manifest_hash').notNull(),
    manifest: jsonb('manifest').$type<string[]>().notNull(),
    emissionEvidence: jsonb('emission_evidence').$type<{
      deploymentReference: string
      sha256: string
    }>(),
    state: text('state').$type<'private_pending' | 'confirmed'>().notNull(),
    legacyHold: integer('legacy_hold').notNull().default(0),
    sqlRecord: jsonb('sql_record').$type<AdultRemovalPeerRecord>(),
    sqlRemovedAt: at('sql_removed_at').notNull(),
    confirmedAt: at('confirmed_at'),
  },
  (t) => [
    unique('demo_private_operation_owner_uq').on(t.id, t.accountId),
    check(
      'demo_private_operation_kind_ck',
      sql`${t.kind} in ('emission_cut','adult_removal','legacy_account','retention') and (${t.kind}='emission_cut')=(${t.accountId} is null) and (${t.kind}='emission_cut')=(${t.emissionEvidence} is not null) and (${t.kind}<>'emission_cut' or (${t.id}='d36c047e-1b55-4e88-b8d3-b77e44d8a777'::uuid and ${t.state}='confirmed' and ${t.manifest}='[]'::jsonb))`,
    ),
    check(
      'demo_private_operation_state_ck',
      sql`${t.state} in ('private_pending','confirmed') and (${t.state}='confirmed')=(${t.confirmedAt} is not null) and ${t.legacyHold}>=0 and (${t.state}<>'confirmed' or ${t.legacyHold}=0)`,
    ),
    check(
      'demo_private_operation_hash_ck',
      sql`${t.requestHash} ~ '^[0-9a-f]{64}$' and ${t.manifestHash} ~ '^[0-9a-f]{64}$'`,
    ),
  ],
)

/** No FK to mutable demos/Auth: this is retained until the exact key is fenced, even after SQL purge. */
export const activityDemoPrivateObjects = members.table(
  'activity_demo_private_objects',
  {
    id: uuid('id').primaryKey(),
    accountId: uuid('account_id').notNull(),
    demoId: uuid('demo_id').notNull(),
    stepId: uuid('step_id').notNull(),
    sha256: text('sha256').notNull(),
    storageKey: text('storage_key').notNull(),
    issuedAt: at('issued_at').notNull(),
    committedAt: at('committed_at'),
    operationId: uuid('operation_id'),
    intentHash: text('intent_hash'),
    attempts: integer('attempts').notNull().default(0),
    claimToken: uuid('claim_token'),
    claimedAt: at('claimed_at'),
    leaseUntil: at('lease_until'),
    notBefore: at('not_before').notNull(),
    completedAt: at('completed_at'),
    tombstoneSha256: text('tombstone_sha256'),
    tombstoneEtag: text('tombstone_etag'),
  },
  (t) => [
    unique('demo_private_object_key_uq').on(t.storageKey),
    foreignKey({
      name: 'demo_private_object_operation_owner_fk',
      columns: [t.operationId, t.accountId],
      foreignColumns: [activityDemoPrivateOperations.id, activityDemoPrivateOperations.accountId],
    }).onDelete('restrict'),
    index('demo_private_object_owner_idx').on(t.accountId, t.demoId),
    index('demo_private_object_queue_idx').on(t.notBefore, t.id),
    check(
      'demo_private_object_key_ck',
      sql`${t.storageKey}=concat('activity-demos/v2/',${t.accountId}::text,'/',${t.demoId}::text,'/',${t.id}::text,'/',${t.stepId}::text,'/',${t.sha256},'.json') and ${t.sha256} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      'demo_private_object_state_ck',
      sql`${t.attempts}>=0 and (${t.operationId} is null)=(${t.intentHash} is null) and (${t.claimToken} is null)=(${t.claimedAt} is null) and (${t.claimToken} is null)=(${t.leaseUntil} is null) and (${t.completedAt} is null)=(${t.tombstoneSha256} is null) and (${t.completedAt} is null)=(${t.tombstoneEtag} is null) and (${t.attempts}=0 or ${t.operationId} is not null) and (${t.completedAt} is null or ${t.attempts}>0)`,
    ),
  ],
)

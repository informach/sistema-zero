/** Isolated schema proposal: not imported by schema.ts, generated or composed before Root review. */

import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  foreignKey,
  integer,
  jsonb,
  type PgTableExtraConfigValue,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'
import {
  PENSA_HISTORY_SOURCES,
  type PensaHistoryDecisionRecord,
  type PensaHistoryItem,
  type PensaHistoryKey,
  type PensaHistoryPlanRecord,
  type PensaHistorySourceOperationRecord,
} from '../../../domain/pensa/pensa-history'

const members = pgSchema('members'),
  instant = (name: string) => timestamp(name, { withTimezone: true, precision: 6, mode: 'string' })
export const pensaHistoryPlans = members.table(
  'pensa_history_plans',
  {
    id: uuid('id').primaryKey(),
    actorId: uuid('actor_id').notNull(),
    requestSha256: text('request_sha256').notNull(),
    record: jsonb('record').$type<PensaHistoryPlanRecord>().notNull(),
    recordSha256: text('record_sha256').notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (t) => [
    check(
      'pensa_history_plan_hash_ck',
      sql`${t.requestSha256} ~ '^[a-f0-9]{64}$' and ${t.recordSha256} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      'pensa_history_plan_content_ck',
      sql`(${t.record}->>'version'='pensa_history_plan_v1' and ${t.record}->'plan'->>'id'=${t.id}::text and ${t.record}->'audit'->>'actorId'=${t.actorId}::text) is true`,
    ),
  ],
)
export const pensaHistoryItems = members.table(
  'pensa_history_items',
  {
    planId: uuid('plan_id')
      .notNull()
      .references(() => pensaHistoryPlans.id, { onDelete: 'restrict' }),
    keySha256: text('key_sha256').notNull(),
    source: text('source', { enum: PENSA_HISTORY_SOURCES }).notNull(),
    physicalParts: text('physical_parts').array().notNull(),
    projectId: uuid('project_id'),
    projectPresent: boolean('project_present'),
    relation: text('relation', {
      enum: ['project', 'shared_unresolved', 'financial_reference', 'cleanup_reference'],
    }).notNull(),
    rowSha256: text('row_sha256').notNull(),
    summary: jsonb('summary').$type<PensaHistoryItem>().notNull(),
    summarySha256: text('summary_sha256').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.planId, t.keySha256] }),
    unique('pensa_history_item_observation_uq').on(t.planId, t.keySha256, t.rowSha256),
    check(
      'pensa_history_item_hash_ck',
      sql`${t.keySha256} ~ '^[a-f0-9]{64}$' and ${t.rowSha256} ~ '^[a-f0-9]{64}$' and ${t.summarySha256} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      'pensa_history_item_source_ck',
      sql`${t.source} in (${sql.join(
        PENSA_HISTORY_SOURCES.map((source) => sql`${source}`),
        sql`, `,
      )}) and ${t.relation} in ('project','shared_unresolved','financial_reference','cleanup_reference')`,
    ),
    check(
      'pensa_history_item_parts_ck',
      sql`cardinality(${t.physicalParts})=case ${t.source} when 'members' then 2 when 'roles' then 3 when 'daily' then 3 when 'providerUsage' then 2 else 1 end`,
    ),
    check(
      'pensa_history_item_content_ck',
      sql`(${t.summary}->'key'->>'source'=${t.source} and ${t.summary}->'key'->'parts'=to_jsonb(${t.physicalParts}) and ${t.summary}->>'rowSha256'=${t.rowSha256} and ${t.summary}->>'relation'=${t.relation} and ${t.summary}->'projectId'=coalesce(to_jsonb(${t.projectId}),'null'::jsonb) and ${t.summary}->'projectPresent'=coalesce(to_jsonb(${t.projectPresent}),'null'::jsonb)) is true`,
    ),
  ],
)
export const pensaHistoryDecisions = members.table(
  'pensa_history_decisions',
  {
    id: uuid('id').primaryKey(),
    planId: uuid('plan_id').notNull(),
    keySha256: text('key_sha256').notNull(),
    rowSha256: text('row_sha256').notNull(),
    identitySha256: text('identity_sha256').notNull(),
    actorId: uuid('actor_id').notNull(),
    expectedHeadId: uuid('expected_head_id'),
    requestSha256: text('request_sha256').notNull(),
    record: jsonb('record').$type<PensaHistoryDecisionRecord>().notNull(),
    recordSha256: text('record_sha256').notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (t): PgTableExtraConfigValue[] => [
    foreignKey({
      name: 'pensa_history_decision_item_fk',
      columns: [t.planId, t.keySha256, t.rowSha256],
      foreignColumns: [
        pensaHistoryItems.planId,
        pensaHistoryItems.keySha256,
        pensaHistoryItems.rowSha256,
      ],
    }).onDelete('restrict'),
    unique('pensa_history_decision_key_uq').on(t.id, t.keySha256),
    unique('pensa_history_decision_observation_uq').on(t.id, t.keySha256, t.rowSha256),
    foreignKey({
      name: 'pensa_history_decision_previous_fk',
      columns: [t.expectedHeadId, t.keySha256],
      foreignColumns: [t.id, t.keySha256],
    }).onDelete('restrict'),
    check(
      'pensa_history_decision_hash_ck',
      sql`${t.keySha256} ~ '^[a-f0-9]{64}$' and ${t.rowSha256} ~ '^[a-f0-9]{64}$' and ${t.identitySha256} ~ '^[a-f0-9]{64}$' and ${t.requestSha256} ~ '^[a-f0-9]{64}$' and ${t.recordSha256} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      'pensa_history_decision_content_ck',
      sql`(${t.record}->>'version'='pensa_history_decision_v1' and ${t.record}->'command'->>'id'=${t.id}::text and ${t.record}->'command'->>'planId'=${t.planId}::text and ${t.record}->'command'->>'expectedRowSha256'=${t.rowSha256} and ${t.record}->'command'->>'expectedIdentitySha256'=${t.identitySha256} and ${t.record}->'audit'->>'actorId'=${t.actorId}::text) is true`,
    ),
  ],
)
export const pensaHistoryHeads = members.table(
  'pensa_history_heads',
  {
    keySha256: text('key_sha256').primaryKey(),
    key: jsonb('key').$type<PensaHistoryKey>().notNull(),
    decisionId: uuid('decision_id').notNull(),
    rowSha256: text('row_sha256').notNull(),
    updatedAt: instant('updated_at').notNull(),
  },
  (t) => [
    foreignKey({
      name: 'pensa_history_head_decision_fk',
      columns: [t.decisionId, t.keySha256, t.rowSha256],
      foreignColumns: [
        pensaHistoryDecisions.id,
        pensaHistoryDecisions.keySha256,
        pensaHistoryDecisions.rowSha256,
      ],
    }).onDelete('restrict'),
  ],
)
export const pensaSourceOperations = members.table(
  'pensa_source_operations',
  {
    id: uuid('id').primaryKey(),
    actorId: uuid('actor_id').notNull(),
    requestSha256: text('request_sha256').notNull(),
    record: jsonb('record').$type<PensaHistorySourceOperationRecord>().notNull(),
    recordSha256: text('record_sha256').notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (t) => [
    check(
      'pensa_source_operation_hash_ck',
      sql`${t.requestSha256} ~ '^[a-f0-9]{64}$' and ${t.recordSha256} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      'pensa_source_operation_content_ck',
      sql`(${t.record}->>'version'='pensa_history_source_operation_v1' and ${t.record}->'command'->>'id'=${t.id}::text and ${t.record}->'after'->>'operationId'=${t.id}::text and ${t.record}->'audit'->>'actorId'=${t.actorId}::text) is true`,
    ),
  ],
)
export const pensaSourceControls = members.table(
  'pensa_source_controls',
  {
    id: text('id').primaryKey(),
    mode: text('mode', { enum: ['legacy', 'frozen', 'canonical'] }).notNull(),
    version: integer('version').notNull(),
    operationId: uuid('operation_id').references(() => pensaSourceOperations.id, {
      onDelete: 'restrict',
    }),
    updatedAt: instant('updated_at').notNull(),
  },
  (t) => [
    check('pensa_source_id_ck', sql`${t.id}='pensa'`),
    check(
      'pensa_source_state_ck',
      sql`(${t.mode}='legacy' and ${t.version}=0 and ${t.operationId} is null) or (${t.mode}='frozen' and ${t.version}>=1 and ${t.operationId} is not null) or (${t.mode}='canonical' and ${t.version}>=2 and ${t.operationId} is not null)`,
    ),
  ],
)

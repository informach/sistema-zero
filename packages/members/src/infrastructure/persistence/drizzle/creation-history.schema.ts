import type { LearningSubject } from '@sistemazero/core/learning-identity'
import { sql } from 'drizzle-orm'
import {
  check,
  foreignKey,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import type { CourseAudience } from '../../../domain/course/course'
import type { CreationSourceNativeBaselineEntry } from '../../../domain/creations/creation-source-cut'
import { creationToolEnum } from './creation-tool.schema'

const members = pgSchema('members')

function creationHistoryPhysicalKeyFields() {
  return {
    userId: uuid('user_id').notNull(),
    physicalAudience: text('physical_audience').$type<CourseAudience>().notNull(),
    scope: text('scope').$type<'item' | 'inventory' | 'causal_unit'>().notNull(),
    tool: creationToolEnum('tool').notNull(),
    scopeRef: varchar('scope_ref', { length: 64 }).notNull(),
  }
}

/** Coortes congelam referências/hash, não bytes R2, licença ou atribuição de identidade. */
export const creationHistoryPlans = members.table(
  'creation_history_plans',
  {
    id: uuid('id').primaryKey(),
    actorId: uuid('actor_id').notNull(),
    actorSessionId: uuid('actor_session_id').notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    record: jsonb('record')
      .$type<import('../../../domain/creations/creation-history').CreationHistoryPlanRecord>()
      .notNull(),
    recordHash: varchar('record_hash', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    check('creation_history_plans_record_check', sql`(jsonb_typeof(${t.record})='object') is true`),
    check(
      'creation_history_plans_hash_check',
      sql`${t.requestHash} ~ '^[0-9a-f]{64}$' and ${t.recordHash} ~ '^[0-9a-f]{64}$'`,
    ),
  ],
)

export const creationHistoryItems = members.table(
  'creation_history_items',
  {
    planId: uuid('plan_id')
      .notNull()
      .references(() => creationHistoryPlans.id),
    ...creationHistoryPhysicalKeyFields(),
    keyHash: varchar('key_hash', { length: 64 }).notNull(),
    sourceHash: varchar('source_hash', { length: 64 }).notNull(),
    summary: jsonb('summary')
      .$type<import('../../../domain/creations/creation-history').CreationHistorySummary>()
      .notNull(),
    summaryHash: varchar('summary_hash', { length: 64 }).notNull(),
  },
  (t) => [
    primaryKey({ name: 'creation_history_items_pk', columns: [t.planId, t.keyHash] }),
    unique('creation_history_items_snapshot_uq').on(
      t.planId,
      t.userId,
      t.physicalAudience,
      t.scope,
      t.tool,
      t.scopeRef,
      t.sourceHash,
    ),
    check('creation_history_items_json_check', sql`(jsonb_typeof(${t.summary})='object') is true`),
    check(
      'creation_history_items_hash_check',
      sql`${t.keyHash} ~ '^[0-9a-f]{64}$' and ${t.sourceHash} ~ '^[0-9a-f]{64}$' and ${t.summaryHash} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      'creation_history_items_scope_check',
      sql`(${t.physicalAudience} in ('adult','kids') and ((${t.scope}='inventory' and ${t.scopeRef}='') or (${t.scope}='item' and length(${t.scopeRef})>0) or (${t.scope}='causal_unit' and ${t.tool}='pinta' and ${t.scopeRef} ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'))) is true`,
    ),
  ],
)

export const creationHistoryDecisions = members.table(
  'creation_history_decisions',
  {
    id: uuid('id').primaryKey(),
    planId: uuid('plan_id').notNull(),
    ...creationHistoryPhysicalKeyFields(),
    sourceHash: varchar('source_hash', { length: 64 }).notNull(),
    identityHash: varchar('identity_hash', { length: 64 }).notNull(),
    actorId: uuid('actor_id').notNull(),
    actorSessionId: uuid('actor_session_id').notNull(),
    state: text('state').$type<'assigned' | 'retained_review'>().notNull(),
    targetKind: text('target_kind').$type<LearningSubject['kind']>(),
    targetCreatorAccountSnapshotId: uuid('target_creator_account_snapshot_id'),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    record: jsonb('record')
      .$type<import('../../../domain/creations/creation-history').CreationHistoryDecisionRecord>()
      .notNull(),
    recordHash: varchar('record_hash', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    unique('creation_history_decisions_key_uq').on(
      t.id,
      t.userId,
      t.physicalAudience,
      t.scope,
      t.tool,
      t.scopeRef,
    ),
    unique('creation_history_decisions_binding_uq').on(
      t.id,
      t.userId,
      t.physicalAudience,
      t.scope,
      t.tool,
      t.scopeRef,
      t.targetKind,
      t.targetCreatorAccountSnapshotId,
      t.sourceHash,
    ),
    foreignKey({
      name: 'creation_history_decision_item_fk',
      columns: [t.planId, t.userId, t.physicalAudience, t.scope, t.tool, t.scopeRef, t.sourceHash],
      foreignColumns: [
        creationHistoryItems.planId,
        creationHistoryItems.userId,
        creationHistoryItems.physicalAudience,
        creationHistoryItems.scope,
        creationHistoryItems.tool,
        creationHistoryItems.scopeRef,
        creationHistoryItems.sourceHash,
      ],
    }),
    check(
      'creation_history_decisions_record_check',
      sql`(jsonb_typeof(${t.record})='object') is true`,
    ),
    check(
      'creation_history_decisions_hash_check',
      sql`${t.requestHash} ~ '^[0-9a-f]{64}$' and ${t.recordHash} ~ '^[0-9a-f]{64}$' and ${t.sourceHash} ~ '^[0-9a-f]{64}$' and ${t.identityHash} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      'creation_history_decisions_target_check',
      sql`((${t.state}='retained_review' and ${t.targetKind} is null and ${t.targetCreatorAccountSnapshotId} is null) or (${t.state}='assigned' and ${t.targetCreatorAccountSnapshotId} is not null and ((${t.targetKind}='adult_account' and ${t.targetCreatorAccountSnapshotId}=${t.userId}) or ${t.targetKind}='learner_profile'))) is true`,
    ),
  ],
)

export const creationHistoryHeads = members.table(
  'creation_history_heads',
  {
    ...creationHistoryPhysicalKeyFields(),
    decisionId: uuid('decision_id').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    primaryKey({
      name: 'creation_history_heads_pk',
      columns: [t.userId, t.physicalAudience, t.scope, t.tool, t.scopeRef],
    }),
    foreignKey({
      name: 'creation_history_head_decision_fk',
      columns: [t.decisionId, t.userId, t.physicalAudience, t.scope, t.tool, t.scopeRef],
      foreignColumns: [
        creationHistoryDecisions.id,
        creationHistoryDecisions.userId,
        creationHistoryDecisions.physicalAudience,
        creationHistoryDecisions.scope,
        creationHistoryDecisions.tool,
        creationHistoryDecisions.scopeRef,
      ],
    }),
  ],
)

export const creationSourceOperations = members.table(
  'creation_source_operations',
  {
    id: uuid('id').primaryKey(),
    actorId: uuid('actor_id').notNull(),
    actorSessionId: uuid('actor_session_id').notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    // Virada, lote V7a: o freeze (frozen/1, registro V1) e a ativação (canonical/2, registro V2).
    mode: text('mode').$type<'frozen' | 'canonical'>().notNull(),
    version: integer('version').notNull(),
    record: jsonb('record')
      .$type<
        | import('../../../domain/creations/creation-history').CreationSourceOperationRecord
        | import('../../../domain/creations/creation-source-cut').CreationSourceActivationRecord
      >()
      .notNull(),
    recordHash: varchar('record_hash', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, precision: 6 }).notNull(),
    /**
     * Virada, lote V7a: só na ativação, a linha de base das linhas e intenções nativas de família e
     * adulto por sujeito (a prova da desativação). Fora do registro: o leitor V2 corre em toda
     * leitura canônica e não lê esta coluna; o registro guarda o hash dela.
     */
    nativeBaseline: jsonb('native_baseline').$type<CreationSourceNativeBaselineEntry[]>(),
  },
  (t) => [
    unique('creation_source_operations_state_uq').on(t.id, t.mode, t.version),
    check(
      'creation_source_operations_state_check',
      sql`((${t.mode}='frozen' and ${t.version}=1 and ${t.nativeBaseline} is null) or (${t.mode}='canonical' and ${t.version}=2 and jsonb_typeof(${t.nativeBaseline})='array')) is true`,
    ),
    check(
      'creation_source_operations_record_check',
      sql`(jsonb_typeof(${t.record})='object') is true`,
    ),
    check(
      'creation_source_operations_hash_check',
      sql`${t.requestHash} ~ '^[0-9a-f]{64}$' and ${t.recordHash} ~ '^[0-9a-f]{64}$'`,
    ),
  ],
)

export const creationSourceControls = members.table(
  'creation_source_controls',
  {
    id: text('id').$type<'creations'>().primaryKey(),
    mode: text('mode').$type<'legacy' | 'frozen' | 'canonical'>().notNull().default('legacy'),
    version: integer('version').notNull().default(0),
    operationId: uuid('operation_id'),
  },
  (t) => [
    check(
      'creation_source_controls_state_check',
      sql`(${t.id}='creations' and ((${t.mode}='legacy' and ${t.version}=0 and ${t.operationId} is null) or (${t.mode} in ('frozen','canonical') and ${t.version}>0 and ${t.operationId} is not null))) is true`,
    ),
    foreignKey({
      name: 'creation_source_control_operation_fk',
      columns: [t.operationId, t.mode, t.version],
      foreignColumns: [
        creationSourceOperations.id,
        creationSourceOperations.mode,
        creationSourceOperations.version,
      ],
    }),
  ],
)

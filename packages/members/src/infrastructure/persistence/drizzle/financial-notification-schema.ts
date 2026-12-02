import { sql } from 'drizzle-orm'
import {
  type AnyPgColumn,
  bigint,
  check,
  foreignKey,
  index,
  integer,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'
import type { FinancialNotificationReason } from '../../../domain/ports/financial-source-notification-queue.port'

const members = pgSchema('members')
const instant = (name: string) => timestamp(name, { withTimezone: true })

/** A durable source reservation is scheduling metadata, never a financial/account authority. */
export const financialNotificationSources = members.table(
  'financial_notification_sources',
  {
    sourceKind: text('source_kind').$type<'payment' | 'subscription'>().notNull(),
    sourceId: uuid('source_id').notNull(),
    consumerId: text('consumer_id').notNull(),
    token: uuid('token'),
    eventId: uuid('event_id').references((): AnyPgColumn => financialSourceNotifications.eventId),
    leaseUntil: instant('lease_until'),
    createdAt: instant('created_at').notNull().default(sql`date_trunc('milliseconds',now())`),
    updatedAt: instant('updated_at').notNull().default(sql`date_trunc('milliseconds',now())`),
  },
  (t) => [
    primaryKey({ columns: [t.sourceKind, t.sourceId] }),
    unique('financial_notification_source_owner_uq').on(t.sourceKind, t.sourceId, t.consumerId),
    unique('financial_notification_source_token_uq').on(t.token),
    index('financial_notification_lease_event_idx')
      .on(t.eventId)
      .where(sql`${t.eventId} is not null`),
    check(
      'financial_notification_source_identity',
      sql`${t.sourceKind} in ('payment','subscription') and length(${t.consumerId}) between 1 and 1024 and octet_length(${t.consumerId})=length(${t.consumerId}) and ${t.consumerId} ~ '^[!-~]+$'`,
    ),
    check(
      'financial_notification_source_lease',
      sql`((${t.token} is null)=(${t.eventId} is null) and (${t.token} is null)=(${t.leaseUntil} is null) and (${t.leaseUntil} is null or (isfinite(${t.leaseUntil}) and ${t.leaseUntil}>${t.updatedAt} and ${t.leaseUntil}<=${t.updatedAt}+interval '45 seconds'))) is true`,
    ),
    check(
      'financial_notification_source_dates',
      sql`isfinite(${t.createdAt}) and isfinite(${t.updatedAt}) and ${t.updatedAt}>=${t.createdAt}`,
    ),
  ],
)

/** Small received pointers only. Money, original buyer and access are verified independently. */
export const financialSourceNotifications = members.table(
  'financial_source_notifications',
  {
    eventId: uuid('event_id').primaryKey(),
    sourceKind: text('source_kind').$type<'payment' | 'subscription'>().notNull(),
    sourceId: uuid('source_id').notNull(),
    consumerId: text('consumer_id').notNull(),
    sourceVersion: bigint('source_version', { mode: 'number' }).notNull(),
    snapshotHash: text('snapshot_hash').notNull(),
    state: text('state').$type<'pending' | 'completed' | 'review'>().notNull().default('pending'),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: instant('next_attempt_at').default(sql`date_trunc('milliseconds',now())`),
    lastAttemptAt: instant('last_attempt_at'),
    lastReason: text('last_reason').$type<FinancialNotificationReason>(),
    outcome: text('outcome').$type<'applied' | 'refreshed' | 'obsolete' | 'account-deleted'>(),
    observedSourceVersion: bigint('observed_source_version', { mode: 'number' }),
    receivedAt: instant('received_at').notNull().default(sql`date_trunc('milliseconds',now())`),
    updatedAt: instant('updated_at').notNull().default(sql`date_trunc('milliseconds',now())`),
    completedAt: instant('completed_at'),
  },
  (t) => [
    unique('financial_notification_source_version_uq').on(
      t.sourceKind,
      t.sourceId,
      t.sourceVersion,
    ),
    foreignKey({
      name: 'financial_notification_source_owner_fk',
      columns: [t.sourceKind, t.sourceId, t.consumerId],
      foreignColumns: [
        financialNotificationSources.sourceKind,
        financialNotificationSources.sourceId,
        financialNotificationSources.consumerId,
      ],
    }),
    index('financial_notification_due_idx')
      .on(t.nextAttemptAt, t.sourceKind, t.sourceId, t.sourceVersion)
      .where(sql`${t.state}='pending'`),
    check(
      'financial_notification_identity',
      sql`${t.sourceKind} in ('payment','subscription') and length(${t.consumerId}) between 1 and 1024 and octet_length(${t.consumerId})=length(${t.consumerId}) and ${t.consumerId} ~ '^[!-~]+$' and ${t.sourceVersion} between 1 and 9007199254740991 and ${t.snapshotHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check('financial_notification_attempts', sql`${t.attempts}>=0`),
    check(
      'financial_notification_state',
      sql`(${t.state} in ('pending','completed','review') and ((${t.state}='pending')=(${t.nextAttemptAt} is not null)) and ((${t.state}='completed')=(${t.completedAt} is not null)) and ((${t.state}='completed')=(${t.outcome} is not null)) and ((${t.state}='completed')=(${t.observedSourceVersion} is not null))) is true`,
    ),
    check(
      'financial_notification_outcome',
      sql`${t.outcome} is null or ${t.outcome} in ('applied','refreshed','obsolete','account-deleted')`,
    ),
    check(
      'financial_notification_reason',
      sql`${t.lastReason} is null or ${t.lastReason} in ('ORIGINAL_REQUIRED','SOURCE_BINDING_REQUIRED','BUYER_REQUIRED','FIRST_DELIVERY_REQUIRED','FINANCING_REQUIRED','PEER_UNAVAILABLE','CONTRACT_CONFLICT','ACCOUNT_INACTIVE','ATTEMPT_LIMIT')`,
    ),
    check(
      'financial_notification_observed_version',
      sql`${t.observedSourceVersion} is null or ${t.observedSourceVersion} between ${t.sourceVersion} and 9007199254740991`,
    ),
    check(
      'financial_notification_dates',
      sql`(isfinite(${t.receivedAt}) and isfinite(${t.updatedAt}) and ${t.updatedAt}>=${t.receivedAt} and (${t.lastAttemptAt} is null or (isfinite(${t.lastAttemptAt}) and ${t.lastAttemptAt}>=${t.receivedAt} and ${t.lastAttemptAt}<=${t.updatedAt})) and (${t.nextAttemptAt} is null or (isfinite(${t.nextAttemptAt}) and ${t.nextAttemptAt}>=${t.receivedAt} and ${t.nextAttemptAt}<=${t.updatedAt}+interval '15 minutes')) and (${t.completedAt} is null or (isfinite(${t.completedAt}) and ${t.completedAt}>=${t.receivedAt} and ${t.completedAt}<=${t.updatedAt}))) is true`,
    ),
  ],
)

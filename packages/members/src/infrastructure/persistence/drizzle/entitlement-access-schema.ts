import { sql } from 'drizzle-orm'
import { boolean, check, integer, pgSchema, primaryKey, text, timestamp } from 'drizzle-orm/pg-core'

const members = pgSchema('members')

/** Shared immutable data. A definition never identifies a purchaser or grants access by itself. */
export const entitlementAccessDefinitions = members.table(
  'entitlement_access_definitions',
  {
    definitionHash: text('definition_hash').primaryKey(),
    status: text('status').$type<'resolved' | 'review'>().notNull(),
    reason: text('reason'),
    intervalCount: integer('interval_count').notNull(),
    body: text('body').notNull(),
    sealed: boolean('sealed').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('entitlement_access_definition_hash', sql`${t.definitionHash} ~ '^[a-f0-9]{64}$'`),
    check(
      'entitlement_access_definition_bounds',
      sql`${t.intervalCount} between 0 and 4096 and octet_length(${t.body}) between 1 and 524288`,
    ),
    check(
      'entitlement_access_definition_status',
      sql`((${t.status}='resolved' and ${t.reason} is null) or (${t.status}='review' and ${t.intervalCount}=0 and ${t.reason} ~ '^[a-z][a-z0-9-]{0,199}$')) is true`,
    ),
    check(
      'entitlement_access_definition_date',
      sql`isfinite(${t.createdAt}) and ${t.createdAt}>='0100-01-01'::timestamptz and ${t.createdAt}<'10000-01-01'::timestamptz`,
    ),
  ],
)

/** The primary key supports the latest start at or before the queried instant. */
export const entitlementAccessIntervals = members.table(
  'entitlement_access_intervals',
  {
    definitionHash: text('definition_hash')
      .notNull()
      .references(() => entitlementAccessDefinitions.definitionHash, { onDelete: 'restrict' }),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.definitionHash, t.startsAt] }),
    check(
      'entitlement_access_interval_dates',
      sql`isfinite(${t.startsAt}) and ${t.startsAt}>='0100-01-01'::timestamptz and ${t.startsAt}<'10000-01-01'::timestamptz and date_trunc('milliseconds',${t.startsAt})=${t.startsAt} and (${t.endsAt} is null or (isfinite(${t.endsAt}) and ${t.endsAt}>${t.startsAt} and ${t.endsAt}<'10000-01-01'::timestamptz and date_trunc('milliseconds',${t.endsAt})=${t.endsAt}))`,
    ),
  ],
)

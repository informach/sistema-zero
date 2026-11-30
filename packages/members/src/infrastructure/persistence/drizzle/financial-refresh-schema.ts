import { sql } from 'drizzle-orm'
import { check, foreignKey, pgSchema, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { financialEntitlementSourceHeads } from './financial-source-schema'

const members = pgSchema('members')

/** Work scheduling only. A claim never proves money, ownership or a fresh execution lease. */
export const financialSourceRefreshClaims = members.table(
  'financial_source_refresh_claims',
  {
    sourceKind: text('source_kind').$type<'payment' | 'subscription'>().notNull(),
    sourceId: uuid('source_id').notNull(),
    token: uuid('token'),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.sourceKind, t.sourceId] }),
    foreignKey({
      columns: [t.sourceKind, t.sourceId],
      foreignColumns: [
        financialEntitlementSourceHeads.sourceKind,
        financialEntitlementSourceHeads.sourceId,
      ],
      name: 'financial_refresh_source_fk',
    }).onDelete('cascade'),
    check('financial_refresh_source_kind', sql`${t.sourceKind} in ('payment','subscription')`),
    check('financial_refresh_lease_pair', sql`(${t.token} is null)=(${t.leaseUntil} is null)`),
    check(
      'financial_refresh_dates',
      sql`(
      isfinite(${t.updatedAt}) and ${t.updatedAt}>='0100-01-01'::timestamptz and ${t.updatedAt}<'10000-01-01'::timestamptz
      and isfinite(${t.nextAttemptAt}) and ${t.nextAttemptAt}>=${t.updatedAt}
      and ${t.nextAttemptAt}<=${t.updatedAt}+interval '20 seconds'
      and (${t.leaseUntil} is null or (isfinite(${t.leaseUntil})
        and ${t.leaseUntil}>${t.updatedAt} and ${t.leaseUntil}<=${t.updatedAt}+interval '20 seconds'))
    ) is true`,
    ),
  ],
)

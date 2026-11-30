import type { PurchasedAccessPolicy, PurchaseFulfillmentSnapshot } from '@sistemazero/core/commerce'
import { type SQL, sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

const members = pgSchema('members'),
  instant = (name: string) => timestamp(name, { withTimezone: true }),
  strictCheck = (name: string, predicate: SQL) => check(name, sql`(${predicate}) is true`)

/** Immutable delivery contract per paid source, distinct from whether fulfillment has completed. */
export const purchaseFulfillmentContracts = members.table(
  'purchase_fulfillment_contracts',
  {
    sourceKind: text('source_kind', { enum: ['payment', 'subscription'] }).notNull(),
    sourceId: uuid('source_id').notNull(),
    accountId: uuid('account_id').notNull(),
    contractHash: text('contract_hash').notNull(),
    fulfillment: jsonb('fulfillment').$type<PurchaseFulfillmentSnapshot>().notNull(),
    accessPolicy: jsonb('access_policy').$type<PurchasedAccessPolicy>().notNull(),
    termsVersion: text('terms_version').notNull(),
    billingIntervalMonths: integer('billing_interval_months'),
    purchasedAt: instant('purchased_at').notNull(),
    capturedAt: instant('captured_at').notNull().defaultNow(),
    fulfilledAt: instant('fulfilled_at'),
  },
  (t) => [
    primaryKey({ columns: [t.sourceKind, t.sourceId] }),
    index('purchase_fulfillment_account_idx').on(t.accountId),
    strictCheck(
      'purchase_fulfillment_identity',
      sql`${t.sourceKind} in ('payment','subscription') and ${t.contractHash} ~ '^[a-f0-9]{64}$' and length(${t.termsVersion}) between 1 and 200`,
    ),
    strictCheck(
      'purchase_fulfillment_payload',
      sql`jsonb_typeof(${t.fulfillment})='object' and ${t.fulfillment}->'version'='1'::jsonb and octet_length(${t.fulfillment}::text)<=65536`,
    ),
    strictCheck(
      'purchase_fulfillment_source_policy',
      sql`jsonb_typeof(${t.accessPolicy})='object' and
    ((${t.sourceKind}='subscription' and ${t.accessPolicy}->>'mode'='billing_cycle' and ${t.billingIntervalMonths} between 1 and 1200)
    or (${t.sourceKind}='payment' and ${t.accessPolicy}->>'mode' in ('fixed','lifetime') and ${t.billingIntervalMonths} is null))`,
    ),
    strictCheck(
      'purchase_fulfillment_completed',
      sql`${t.fulfilledAt} is null or ${t.fulfilledAt}>=${t.capturedAt}`,
    ),
    strictCheck(
      'purchase_fulfillment_policy_shape',
      sql`
    ${t.accessPolicy} ?& array['mode','durationValue','durationUnit']
    and (${t.accessPolicy} - array['mode','durationValue','durationUnit'])='{}'::jsonb
    and ((${t.accessPolicy}->>'mode' in ('lifetime','billing_cycle') and ${t.accessPolicy}->'durationValue'='null'::jsonb and ${t.accessPolicy}->'durationUnit'='null'::jsonb)
    or (${t.accessPolicy}->>'mode'='fixed' and ${t.accessPolicy}->>'durationUnit' in ('days','months')
      and case when jsonb_typeof(${t.accessPolicy}->'durationValue')='number' then
        (${t.accessPolicy}->>'durationValue')::numeric between 1 and 2000000000
        and (${t.accessPolicy}->>'durationValue')::numeric=trunc((${t.accessPolicy}->>'durationValue')::numeric)
      else false end))`,
    ),
    strictCheck(
      'purchase_fulfillment_finite_dates',
      sql`isfinite(${t.purchasedAt}) and isfinite(${t.capturedAt}) and (${t.fulfilledAt} is null or isfinite(${t.fulfilledAt}))`,
    ),
  ],
)

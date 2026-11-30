import type { HostingSource } from '@sistemazero/core/multiplayer'
import { sql } from 'drizzle-orm'
import {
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
import type { HostingSourceSnapshot } from '../../../domain/studio/hosting-source-state'

const members = pgSchema('members')

/** Immutable normalized history. This storage proof does not replace the application's authority checks. */
export const studioHostingSourceSnapshots = members.table(
  'studio_hosting_source_snapshots',
  {
    sourceKind: text('source_kind').$type<HostingSource['kind']>().notNull(),
    sourceId: text('source_id').notNull(),
    sourceVersion: bigint('source_version', { mode: 'number' }).notNull(),
    eventId: uuid('event_id').notNull(),
    accountId: uuid('account_id').notNull(),
    definitionHash: text('definition_hash').notNull(),
    dependencyHash: text('dependency_hash').notNull(),
    contentHash: text('content_hash').notNull(),
    snapshotHash: text('snapshot_hash').notNull(),
    status: text('status').$type<'resolved' | 'review'>().notNull(),
    snapshot: jsonb('snapshot').$type<HostingSourceSnapshot>().notNull(),
    snapshotBytes: integer('snapshot_bytes').generatedAlwaysAs(sql`octet_length("snapshot"::text)`),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.sourceKind, t.sourceId, t.sourceVersion] }),
    unique('studio_hosting_source_event_uq').on(t.eventId),
    index('studio_hosting_source_history_account_idx').on(t.accountId, t.recordedAt),
    check(
      'studio_hosting_source_snapshot_identity',
      sql`(${t.sourceKind} in ('purchase','subscription','manual','institution-license') and length(${t.sourceId}) between 1 and 160 and ${t.sourceVersion} between 1 and 9007199254740991) is true`,
    ),
    check(
      'studio_hosting_source_snapshot_hashes',
      sql`(${t.definitionHash} ~ '^[a-f0-9]{64}$' and ${t.dependencyHash} ~ '^[a-f0-9]{64}$' and ${t.contentHash} ~ '^[a-f0-9]{64}$' and ${t.snapshotHash} ~ '^[a-f0-9]{64}$') is true`,
    ),
    check(
      'studio_hosting_source_snapshot_body',
      sql`(
    jsonb_typeof(${t.snapshot})='object' and octet_length(${t.snapshot}::text)<=3145728
    and ${t.snapshot}->'version'='1'::jsonb
    and ${t.snapshot}->>'eventId'=${t.eventId}::text
    and ${t.snapshot}->'sourceVersion'=to_jsonb(${t.sourceVersion})
    and ${t.snapshot}#>>'{definition,accountId}'=${t.accountId}::text
    and ${t.snapshot}#>>'{definition,source,kind}'=${t.sourceKind}
    and ${t.snapshot}#>>'{definition,source,id}'=${t.sourceId}
    and ${t.snapshot}->>'definitionHash'=${t.definitionHash}
    and ${t.snapshot}->>'dependencyHash'=${t.dependencyHash}
    and ${t.snapshot}->>'contentHash'=${t.contentHash}
    and jsonb_typeof(${t.snapshot}->'dependencies')='array' and jsonb_array_length(${t.snapshot}->'dependencies') between 1 and 512
    and jsonb_typeof(${t.snapshot}->'watermarks')='array' and jsonb_array_length(${t.snapshot}->'watermarks') between 1 and 512
    and ${t.snapshot}#>>'{resolution,status}'=${t.status}
    and ((${t.status}='resolved' and jsonb_typeof(${t.snapshot}#>'{resolution,intervals}')='array'
      and jsonb_array_length(${t.snapshot}#>'{resolution,intervals}')<=4096)
      or (${t.status}='review' and ${t.snapshot}#>'{resolution,intervals}' is null
      and ${t.snapshot}#>'{resolution,effectiveAt}' is null))
  ) is true`,
    ),
    check(
      'studio_hosting_source_snapshot_date',
      sql`(isfinite(${t.recordedAt}) and ${t.recordedAt}>='0100-01-01'::timestamptz and ${t.recordedAt}<'10000-01-01'::timestamptz) is true`,
    ),
  ],
)

/** Globally unique source ownership, even if its newest snapshot has no intervals. */
export const studioHostingSourceHeads = members.table(
  'studio_hosting_source_heads',
  {
    sourceKind: text('source_kind').$type<HostingSource['kind']>().notNull(),
    sourceId: text('source_id').notNull(),
    sourceVersion: bigint('source_version', { mode: 'number' }).notNull(),
    eventId: uuid('event_id').notNull(),
    accountId: uuid('account_id').notNull(),
    beneficiaryProfileId: uuid('beneficiary_profile_id'),
    definitionHash: text('definition_hash').notNull(),
    dependencyHash: text('dependency_hash').notNull(),
    contentHash: text('content_hash').notNull(),
    snapshotHash: text('snapshot_hash').notNull(),
    status: text('status').$type<'resolved' | 'review'>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.sourceKind, t.sourceId] }),
    foreignKey({
      name: 'studio_hosting_source_head_snapshot_fk',
      columns: [t.sourceKind, t.sourceId, t.sourceVersion],
      foreignColumns: [
        studioHostingSourceSnapshots.sourceKind,
        studioHostingSourceSnapshots.sourceId,
        studioHostingSourceSnapshots.sourceVersion,
      ],
    }).onDelete('restrict'),
    index('studio_hosting_source_head_account_idx').on(t.accountId, t.beneficiaryProfileId),
    check(
      'studio_hosting_source_head_identity',
      sql`(${t.sourceKind} in ('purchase','subscription','manual','institution-license') and length(${t.sourceId}) between 1 and 160 and ${t.sourceVersion} between 1 and 9007199254740991 and ${t.status} in ('resolved','review')) is true`,
    ),
    check(
      'studio_hosting_source_head_hashes',
      sql`(${t.definitionHash} ~ '^[a-f0-9]{64}$' and ${t.dependencyHash} ~ '^[a-f0-9]{64}$' and ${t.contentHash} ~ '^[a-f0-9]{64}$' and ${t.snapshotHash} ~ '^[a-f0-9]{64}$') is true`,
    ),
    check(
      'studio_hosting_source_head_dates',
      sql`(isfinite(${t.createdAt}) and isfinite(${t.updatedAt}) and ${t.updatedAt}>=${t.createdAt} and ${t.createdAt}>='0100-01-01'::timestamptz and ${t.updatedAt}<'10000-01-01'::timestamptz) is true`,
    ),
  ],
)

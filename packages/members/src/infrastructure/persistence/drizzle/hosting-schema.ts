import { type SQL, sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  check,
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

const members = pgSchema('members')
const instant = (name: string) => timestamp(name, { withTimezone: true })
const strictCheck = (name: string, predicate: SQL) => check(name, sql`(${predicate}) is true`)
const version = (column: SQL) => sql`${column} between 1 and 9007199254740991`

/** An append-only proof per published revision; no FK into Auth or Hub. */
export const studioPublicationBindings = members.table(
  'studio_publication_bindings',
  {
    publicationId: uuid('publication_id').notNull(),
    revision: text('revision').notNull(),
    accountId: uuid('account_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    audience: text('audience', { enum: ['kids', 'adult'] }).notNull(),
    ownershipVersion: bigint('ownership_version', { mode: 'number' }).notNull(),
    receiptId: uuid('receipt_id').notNull(),
    receiptHash: text('receipt_hash').notNull(),
    spaceKind: text('space_kind', { enum: ['public', 'family', 'institution'] }).notNull(),
    spaceId: uuid('space_id'),
    createdAt: instant('created_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.publicationId, t.revision] }),
    unique('studio_publication_receipt_uq').on(t.receiptId),
    unique('studio_publication_owner_version_uq').on(t.publicationId, t.ownershipVersion),
    strictCheck('studio_publication_binding_version', version(sql`${t.ownershipVersion}`)),
    strictCheck(
      'studio_publication_binding_revision',
      sql`length(${t.revision}) between 1 and 160`,
    ),
    strictCheck('studio_publication_binding_audience', sql`${t.audience} in ('kids','adult')`),
    strictCheck('studio_publication_binding_receipt', sql`${t.receiptHash} ~ '^[a-f0-9]{64}$'`),
    strictCheck(
      'studio_publication_binding_space',
      sql`(${t.spaceKind} = 'public' and ${t.spaceId} is null) or (${t.spaceKind} in ('family','institution') and ${t.spaceId} is not null)`,
    ),
    index('studio_publication_binding_account_idx').on(t.accountId, t.profileId),
    index('studio_publication_binding_profile_idx').on(t.profileId, t.createdAt),
  ],
)

export const studioHostingIntervals = members.table(
  'studio_hosting_intervals',
  {
    id: uuid('id').primaryKey(),
    accountId: uuid('account_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    sourceKind: text('source_kind', {
      enum: ['purchase', 'subscription', 'manual', 'institution'],
    }).notNull(),
    // Source IDs remain opaque. A manual grant must not fabricate a subscription UUID.
    sourceId: text('source_id').notNull(),
    sourceVersion: bigint('source_version', { mode: 'number' }).notNull(),
    capability: text('capability', { enum: ['single-player', 'multiplayer'] }).notNull(),
    startsAt: instant('starts_at').notNull(),
    endsAt: instant('ends_at'),
    status: text('status', { enum: ['confirmed', 'revoked'] }).notNull(),
    revokedAt: instant('revoked_at'),
    evidenceHash: text('evidence_hash').notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (t) => [
    unique('studio_hosting_interval_source_uq').on(
      t.profileId,
      t.sourceKind,
      t.sourceId,
      t.sourceVersion,
      t.capability,
      t.startsAt,
    ),
    strictCheck(
      'studio_hosting_interval_source',
      sql`${t.sourceKind} in ('purchase','subscription','manual','institution') and length(${t.sourceId}) between 1 and 160 and ${version(sql`${t.sourceVersion}`)}`,
    ),
    strictCheck(
      'studio_hosting_interval_capability',
      sql`${t.capability} in ('single-player','multiplayer')`,
    ),
    strictCheck(
      'studio_hosting_interval_dates',
      sql`${t.endsAt} is null or ${t.endsAt} > ${t.startsAt}`,
    ),
    strictCheck(
      'studio_hosting_interval_status',
      sql`(${t.status} = 'confirmed' and ${t.revokedAt} is null) or (${t.status} = 'revoked' and ${t.revokedAt} is not null)`,
    ),
    strictCheck('studio_hosting_interval_evidence', sql`${t.evidenceHash} ~ '^[a-f0-9]{64}$'`),
    index('studio_hosting_interval_resolve_idx').on(
      t.profileId,
      t.capability,
      t.startsAt,
      t.endsAt,
    ),
    index('studio_hosting_interval_account_idx').on(t.accountId),
    index('studio_hosting_interval_source_idx').on(t.sourceKind, t.sourceId, t.sourceVersion),
    index('studio_hosting_interval_snapshot_idx').on(
      t.profileId,
      t.accountId,
      t.sourceKind,
      t.sourceId,
      t.sourceVersion,
    ),
  ],
)

/** Current policy version per profile. Changes are fenced by rightsEpoch and retained in events. */
export const studioHostingProjection = members.table(
  'studio_hosting_projection',
  {
    profileId: uuid('profile_id').primaryKey(),
    accountId: uuid('account_id').notNull(),
    policyVersion: bigint('policy_version', { mode: 'number' }).notNull(),
    rightsEpoch: bigint('rights_epoch', { mode: 'number' }).notNull(),
    singlePlayerAllowed: boolean('single_player_allowed').notNull(),
    multiplayerAllowed: boolean('multiplayer_allowed').notNull(),
    singlePlayerEnd: instant('single_player_end'),
    multiplayerEnd: instant('multiplayer_end'),
    recheckAt: instant('recheck_at').notNull(),
    intervalIds: uuid('interval_ids').array().notNull(),
    sourceEventIds: uuid('source_event_ids').array().notNull().default(sql`'{}'::uuid[]`),
    projectionHash: text('projection_hash').notNull(),
    deletionFencedAt: instant('deletion_fenced_at'),
    updatedAt: instant('updated_at').notNull(),
  },
  (t) => [
    strictCheck(
      'studio_hosting_projection_versions',
      sql`${version(sql`${t.policyVersion}`)} and ${t.rightsEpoch} between 0 and 9007199254740991`,
    ),
    strictCheck(
      'studio_hosting_projection_fence',
      sql`${t.deletionFencedAt} is null or (not ${t.singlePlayerAllowed} and not ${t.multiplayerAllowed})`,
    ),
    strictCheck('studio_hosting_projection_hash', sql`${t.projectionHash} ~ '^[a-f0-9]{64}$'`),
    strictCheck(
      'studio_hosting_projection_intervals',
      sql`cardinality(${t.intervalIds}) <= 4096 and array_position(${t.intervalIds},null) is null`,
    ),
    index('studio_hosting_projection_account_idx').on(t.accountId),
    strictCheck(
      'studio_hosting_projection_sources',
      sql`cardinality(${t.sourceEventIds}) <= 4096 and array_position(${t.sourceEventIds},null) is null`,
    ),
    index('studio_hosting_projection_recheck_idx').on(t.recheckAt),
  ],
)

export const hostingInbox = members.table(
  'hosting_inbox',
  {
    eventId: uuid('event_id').primaryKey(),
    source: text('source').notNull(),
    aggregateId: text('aggregate_id').notNull(),
    sourceVersion: bigint('source_version', { mode: 'number' }).notNull(),
    payloadHash: text('payload_hash').notNull(),
    receivedAt: instant('received_at').notNull(),
    processedAt: instant('processed_at'),
    outcome: text('outcome', { enum: ['applied', 'obsolete'] }),
  },
  (t) => [
    strictCheck(
      'hosting_inbox_source',
      sql`${t.source} ~ '^[a-z][a-z0-9.-]{0,47}$' and length(${t.aggregateId}) between 1 and 160 and ${version(sql`${t.sourceVersion}`)}`,
    ),
    strictCheck('hosting_inbox_hash', sql`${t.payloadHash} ~ '^[a-f0-9]{64}$'`),
    strictCheck(
      'hosting_inbox_outcome',
      sql`(${t.processedAt} is null and ${t.outcome} is null) or (${t.processedAt} is not null and ${t.outcome} in ('applied','obsolete'))`,
    ),
    index('hosting_inbox_aggregate_idx').on(t.source, t.aggregateId, t.sourceVersion),
    index('hosting_inbox_pending_idx').on(t.receivedAt).where(sql`${t.processedAt} is null`),
  ],
)

/** Structured, bounded internal events; no credentials or full private game state. */
export const hostingOutbox = members.table(
  'hosting_outbox',
  {
    eventId: uuid('event_id').primaryKey(),
    aggregateId: uuid('aggregate_id').notNull(),
    aggregateVersion: bigint('aggregate_version', { mode: 'number' }).notNull(),
    kind: text('kind').notNull(),
    payload: jsonb('payload').$type<Readonly<Record<string, unknown>>>().notNull(),
    payloadHash: text('payload_hash').notNull(),
    createdAt: instant('created_at').notNull(),
    availableAt: instant('available_at').notNull(),
    attempts: integer('attempts').notNull().default(0),
    leaseOwner: uuid('lease_owner'),
    leaseUntil: instant('lease_until'),
    deliveredAt: instant('delivered_at'),
  },
  (t) => [
    strictCheck('hosting_outbox_version', version(sql`${t.aggregateVersion}`)),
    strictCheck('hosting_outbox_kind', sql`${t.kind} ~ '^[a-z][a-z0-9.-]{0,95}$'`),
    strictCheck(
      'hosting_outbox_payload',
      sql`jsonb_typeof(${t.payload}) = 'object' and octet_length(${t.payload}::text) <= 65536 and ${t.payloadHash} ~ '^[a-f0-9]{64}$'`,
    ),
    strictCheck('hosting_outbox_attempts', sql`${t.attempts} between 0 and 2147483647`),
    strictCheck('hosting_outbox_lease', sql`(${t.leaseOwner} is null) = (${t.leaseUntil} is null)`),
    index('hosting_outbox_ready_idx').on(t.availableAt).where(sql`${t.deliveredAt} is null`),
    index('hosting_outbox_lease_idx').on(t.leaseUntil).where(sql`${t.deliveredAt} is null`),
    index('hosting_outbox_aggregate_idx').on(t.aggregateId, t.aggregateVersion),
  ],
)

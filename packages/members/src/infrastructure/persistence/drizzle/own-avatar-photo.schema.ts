import { CREATION_OBJECT_RELEASE_GRACE_MS } from '@sistemazero/core/creations'
import type {
  OwnAvatarPhotoAck,
  OwnAvatarPhotoRequest,
  OwnAvatarPhotoTicket,
} from '@sistemazero/core/own-persona-photo'
import { sql } from 'drizzle-orm'
import {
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
  varchar,
} from 'drizzle-orm/pg-core'
import { creationSubjectGenerations } from './creation-subject-generation.schema'
import { subjectDomainOrigins } from './subject-domain-origin.schema'

const members = pgSchema('members')
/** Isolated proposal, not exported by the main schema or active in runtime yet. */
export const ownAvatarPhotoIntents = members.table(
  'own_avatar_photo_intents',
  {
    subjectKind: text('subject_kind').$type<'adult_account' | 'learner_profile'>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id').notNull(),
    authCreatedAt: timestamp('auth_created_at', {
      withTimezone: true,
      precision: 6,
      mode: 'string',
    }).notNull(),
    operationId: uuid('operation_id').notNull(),
    domain: text('domain').$type<'persona'>().notNull().default('persona'),
    domainReceiptRef: uuid('domain_receipt_ref').notNull(),
    domainOriginHash: varchar('domain_origin_hash', { length: 64 }).notNull(),
    expectedHeadRevision: integer('expected_head_revision').notNull(),
    objectKey: varchar('object_key', { length: 512 }).notNull(),
    sha256: varchar('sha256', { length: 64 }).notNull(),
    bytes: integer('bytes').notNull(),
    request: jsonb('request').$type<OwnAvatarPhotoRequest>().notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    ticket: jsonb('ticket').$type<OwnAvatarPhotoTicket>().notNull(),
    ticketHash: varchar('ticket_hash', { length: 64 }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true, precision: 3 }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true, precision: 3 }).notNull(),
    commitState: text('commit_state').$type<'pending' | 'committed'>().notNull().default('pending'),
    publishedRevision: integer('published_revision'),
    photoUrl: varchar('photo_url', { length: 2048 }),
    ack: jsonb('ack').$type<OwnAvatarPhotoAck>(),
    ackHash: varchar('ack_hash', { length: 64 }),
    proofHash: varchar('proof_hash', { length: 64 }),
    notBefore: timestamp('not_before', { withTimezone: true, precision: 3 }).notNull(),
    lockedAt: timestamp('locked_at', { withTimezone: true, precision: 3 }),
    attempts: integer('attempts').notNull().default(0),
    deletedAt: timestamp('deleted_at', { withTimezone: true, precision: 3 }),
    deletionReceiptHash: varchar('deletion_receipt_hash', { length: 64 }),
  },
  (t) => [
    primaryKey({
      name: 'own_avatar_photo_intents_pk',
      columns: [t.subjectKind, t.subjectId, t.operationId],
    }),
    unique('own_avatar_photo_intents_key_uq').on(t.objectKey),
    unique('own_avatar_photo_intents_revision_uq').on(
      t.subjectKind,
      t.subjectId,
      t.publishedRevision,
    ),
    unique('own_avatar_photo_intents_receipt_uq').on(
      t.subjectKind,
      t.subjectId,
      t.creatorAccountSnapshotId,
      t.authCreatedAt,
      t.operationId,
      t.commitState,
      t.publishedRevision,
    ),
    foreignKey({
      name: 'own_avatar_photo_intents_generation_fk',
      columns: [t.subjectKind, t.subjectId, t.creatorAccountSnapshotId, t.authCreatedAt],
      foreignColumns: [
        creationSubjectGenerations.subjectKind,
        creationSubjectGenerations.subjectId,
        creationSubjectGenerations.creatorAccountSnapshotId,
        creationSubjectGenerations.authCreatedAt,
      ],
    }),
    foreignKey({
      name: 'own_avatar_photo_intents_domain_fk',
      columns: [
        t.subjectKind,
        t.subjectId,
        t.creatorAccountSnapshotId,
        t.authCreatedAt,
        t.domain,
        t.domainReceiptRef,
        t.domainOriginHash,
      ],
      foreignColumns: [
        subjectDomainOrigins.subjectKind,
        subjectDomainOrigins.subjectId,
        subjectDomainOrigins.creatorAccountSnapshotId,
        subjectDomainOrigins.authCreatedAt,
        subjectDomainOrigins.domain,
        subjectDomainOrigins.receiptRef,
        subjectDomainOrigins.originHash,
      ],
    }),
    index('own_avatar_photo_intents_due_idx').on(t.notBefore).where(sql`${t.deletedAt} is null`),
    check(
      'own_avatar_photo_intents_owner_ck',
      sql`((${t.subjectKind}='adult_account' and ${t.creatorAccountSnapshotId}=${t.subjectId}) or ${t.subjectKind}='learner_profile') is true`,
    ),
    check(
      'own_avatar_photo_intents_bytes_ck',
      sql`(${t.bytes}>0 and ${t.bytes}<=5242880 and ${t.expectedHeadRevision}>=0 and ${t.expectedHeadRevision}<2147483647 and ${t.sha256} ~ '^[0-9a-f]{64}$' and ${t.requestHash} ~ '^[0-9a-f]{64}$' and ${t.ticketHash} ~ '^[0-9a-f]{64}$') is true`,
    ),
    check(
      'own_avatar_photo_intents_domain_ck',
      sql`(${t.domain}='persona' and ${t.domainOriginHash} ~ '^[0-9a-f]{64}$' and ${t.ticket}->'domainOrigin'->>'domain'=${t.domain} and ${t.ticket}->'domainOrigin'->>'receiptRef'=${t.domainReceiptRef}::text and ${t.ticket}->'domainOrigin'->>'originHash'=${t.domainOriginHash}) is true`,
    ),
    check(
      'own_avatar_photo_intents_window_ck',
      sql`(isfinite(${t.authCreatedAt}) and isfinite(${t.acceptedAt}) and ${t.expiresAt}=${t.acceptedAt}+interval '600 seconds' and isfinite(${t.notBefore}) and ${t.notBefore}>=${t.expiresAt}+${sql.raw(String(CREATION_OBJECT_RELEASE_GRACE_MS))}*interval '1 millisecond') is true`,
    ),
    check(
      'own_avatar_photo_intents_key_ck',
      sql`(${t.objectKey}='community/' || case when ${t.subjectKind}='adult_account' then 'avatar3d-adult' else 'avatar3d' end || '/native-v1/' || ${t.subjectKind} || '/' || to_char(${t.authCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') || '/' || ${t.subjectId}::text || '/' || ${t.operationId}::text || '.webp') is true`,
    ),
    check(
      'own_avatar_photo_intents_record_ck',
      sql`(jsonb_typeof(${t.request})='object' and jsonb_typeof(${t.ticket})='object' and ${t.request}->>'operationId'=${t.operationId}::text and ${t.request}->>'sha256'=${t.sha256} and ${t.request}->>'bytes'=${t.bytes}::text and ${t.request}->>'contentType'='image/webp' and ${t.request}->>'width'='512' and ${t.request}->>'height'='512' and ${t.ticket}->>'protocol'='own-avatar-photo-v1' and ${t.ticket}->'request'=${t.request} and ${t.ticket}->>'requestHash'=${t.requestHash} and ${t.ticket}->>'objectKey'=${t.objectKey} and ${t.ticket}->>'expectedHeadRevision'=${t.expectedHeadRevision}::text and ${t.ticket}->>'generationCreatedAt'=to_char(${t.authCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') and ${t.ticket}->>'acceptedAt'=to_char(${t.acceptedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') and ${t.ticket}->>'expiresAt'=to_char(${t.expiresAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') and ${t.ticket}->'identity'->>'kind'=${t.subjectKind} and (case when ${t.subjectKind}='adult_account' then ${t.ticket}->'identity'->>'accountId'=${t.subjectId}::text else ${t.ticket}->'identity'->>'profileId'=${t.subjectId}::text and ${t.ticket}->'identity'->>'creatorAccountSnapshotId'=${t.creatorAccountSnapshotId}::text end)) is true`,
    ),
    check(
      'own_avatar_photo_intents_ack_ck',
      sql`((${t.commitState}='pending' and ${t.publishedRevision} is null and ${t.photoUrl} is null and ${t.ack} is null and ${t.ackHash} is null and ${t.proofHash} is null) or (${t.commitState}='committed' and ${t.publishedRevision}=${t.expectedHeadRevision}+1 and ${t.photoUrl} is not null and jsonb_typeof(${t.ack})='object' and ${t.ackHash} ~ '^[0-9a-f]{64}$' and ${t.proofHash} ~ '^[0-9a-f]{64}$' and ${t.ack}->>'protocol'='own-avatar-photo-v1' and ${t.ack}->>'operationId'=${t.operationId}::text and ${t.ack}->>'ticketHash'=${t.ticketHash} and ${t.ack}->>'proofHash'=${t.proofHash} and ${t.ack}->>'revision'=${t.publishedRevision}::text and ${t.ack}->>'photoUrl'=${t.photoUrl})) is true`,
    ),
    check(
      'own_avatar_photo_intents_retirement_ck',
      sql`(${t.attempts}>=0 and (${t.lockedAt} is null or (${t.attempts}>0 and isfinite(${t.lockedAt}))) and ((${t.deletedAt} is null and ${t.deletionReceiptHash} is null) or (isfinite(${t.deletedAt}) and ${t.attempts}>0 and ${t.deletionReceiptHash} ~ '^[0-9a-f]{64}$'))) is true`,
    ),
  ],
)

/** The pointer can reference only a confirmed receipt of the same subject/generation/revision. */
export const ownAvatarPhotoHeads = members.table(
  'own_avatar_photo_heads',
  {
    subjectKind: text('subject_kind').$type<'adult_account' | 'learner_profile'>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id').notNull(),
    authCreatedAt: timestamp('auth_created_at', {
      withTimezone: true,
      precision: 6,
      mode: 'string',
    }).notNull(),
    revision: integer('revision').notNull(),
    operationId: uuid('operation_id').notNull(),
    commitState: text('commit_state').$type<'committed'>().notNull().default('committed'),
    updatedAt: timestamp('updated_at', { withTimezone: true, precision: 3 }).notNull(),
  },
  (t) => [
    primaryKey({ name: 'own_avatar_photo_heads_pk', columns: [t.subjectKind, t.subjectId] }),
    foreignKey({
      name: 'own_avatar_photo_heads_generation_fk',
      columns: [t.subjectKind, t.subjectId, t.creatorAccountSnapshotId, t.authCreatedAt],
      foreignColumns: [
        creationSubjectGenerations.subjectKind,
        creationSubjectGenerations.subjectId,
        creationSubjectGenerations.creatorAccountSnapshotId,
        creationSubjectGenerations.authCreatedAt,
      ],
    }),
    foreignKey({
      name: 'own_avatar_photo_heads_receipt_fk',
      columns: [
        t.subjectKind,
        t.subjectId,
        t.creatorAccountSnapshotId,
        t.authCreatedAt,
        t.operationId,
        t.commitState,
        t.revision,
      ],
      foreignColumns: [
        ownAvatarPhotoIntents.subjectKind,
        ownAvatarPhotoIntents.subjectId,
        ownAvatarPhotoIntents.creatorAccountSnapshotId,
        ownAvatarPhotoIntents.authCreatedAt,
        ownAvatarPhotoIntents.operationId,
        ownAvatarPhotoIntents.commitState,
        ownAvatarPhotoIntents.publishedRevision,
      ],
    }),
    check(
      'own_avatar_photo_heads_owner_ck',
      sql`((${t.subjectKind}='adult_account' and ${t.creatorAccountSnapshotId}=${t.subjectId}) or ${t.subjectKind}='learner_profile') is true`,
    ),
    check(
      'own_avatar_photo_heads_revision_ck',
      sql`(${t.revision}>0 and ${t.commitState}='committed' and isfinite(${t.updatedAt})) is true`,
    ),
  ],
)

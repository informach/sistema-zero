/** Recibos de origem por domínio. Gravação exige geração e proveniência imutável qualificadas. */

import type { LearningSubject } from '@sistemazero/core/learning-identity'
import type {
  SubjectDomain,
  SubjectDomainReviewRecord,
} from '@sistemazero/core/subject-domain-origin'
import { type SQL, sql } from 'drizzle-orm'
import {
  check,
  foreignKey,
  jsonb,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import { canonicalLearnerProfiles } from './canonical-learner-profile.schema'
import { creationSubjectGenerations } from './creation-subject-generation.schema'
import { storageOriginKeyColumn } from './storage-origin-key.schema'

const members = pgSchema('members')
const digest = (parts: SQL[]) =>
  sql`encode(sha256(convert_to(concat_ws(chr(10),${sql.join(parts, sql`, `)}),'UTF8')),'hex')`
const utc6 = (value: SQL) =>
  sql`to_char(${value} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`
const domainCheck = (
  value: SQL,
) => sql`${value} in ('gamification','persona','curriculum','learning','certificates',
  'parent_controls','usage_time','creations','pensa','conversations')`
const hashCheck = (value: SQL) => sql`${value} ~ '^[0-9a-f]{64}$'`

/** Recibo específico de revisão; requires_resolution é auditável e NÃO qualifica um domínio.
 * Não tem FK222: registrar ambiguidade não pode obrigar a criar uma âncora/atribuição. */
export const subjectDomainReviewReceipts = members.table(
  'subject_domain_review_receipts',
  {
    receiptRef: uuid('receipt_ref').primaryKey(),
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id').notNull(),
    authCreatedAt: timestamp('auth_created_at', {
      withTimezone: true,
      precision: 6,
      mode: 'string',
    }).notNull(),
    domain: text('domain').$type<SubjectDomain>().notNull(),
    operationId: uuid('operation_id').notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    reviewScopeHash: varchar('review_scope_hash', { length: 64 }).notNull(),
    beforeSnapshotHash: varchar('before_snapshot_hash', { length: 64 }).notNull(),
    afterSnapshotHash: varchar('after_snapshot_hash', { length: 64 }).notNull(),
    dispositionHash: varchar('disposition_hash', { length: 64 }).notNull(),
    disposition: text('disposition')
      .$type<'confirmed_for_generation' | 'requires_resolution'>()
      .notNull(),
    operatorAccountId: uuid('operator_account_id').notNull(),
    authorityFrameSha256: varchar('authority_frame_sha256', { length: 64 }).notNull(),
    record: jsonb('record').$type<SubjectDomainReviewRecord>().notNull(),
    recordHash: varchar('record_hash', { length: 64 }).notNull(),
    acceptedAt: timestamp('accepted_at', {
      withTimezone: true,
      precision: 6,
      mode: 'string',
    }).notNull(),
    receiptHash: varchar('receipt_hash', { length: 64 }).notNull(),
  },
  (t) => [
    unique('subject_domain_review_operation_uq').on(t.operationId, t.domain),
    // UNIQUE inline: a FK forte não pode depender de um uniqueIndex gerado depois dela.
    unique('subject_domain_review_binding_uq').on(
      t.subjectKind,
      t.subjectId,
      t.creatorAccountSnapshotId,
      t.authCreatedAt,
      t.domain,
      t.receiptRef,
      t.receiptHash,
      t.disposition,
      t.afterSnapshotHash,
      t.authorityFrameSha256,
    ),
    check(
      'subject_domain_review_kind_ck',
      sql`${t.subjectKind} in ('adult_account','learner_profile') and
    (${t.subjectKind}<>'adult_account' or ${t.creatorAccountSnapshotId}=${t.subjectId})`,
    ),
    check('subject_domain_review_domain_ck', domainCheck(sql`${t.domain}`)),
    check(
      'subject_domain_review_dates_ck',
      sql`isfinite(${t.authCreatedAt}) and isfinite(${t.acceptedAt}) and ${t.acceptedAt}>=${t.authCreatedAt}`,
    ),
    check(
      'subject_domain_review_record_ck',
      sql`(jsonb_typeof(${t.record})='object'
      and ${t.record}->>'version'='subject-domain-review-record-v1'
      and ${t.record}#>>'{command,operationId}'=${t.operationId}::text
      and ${t.record}#>>'{command,key,identity,kind}'=${t.subjectKind}
      and ${t.record}#>>'{command,key,domain}'=${t.domain}
      and ${t.record}#>>'{command,key,authCreatedAtUTC6}'=${utc6(sql`${t.authCreatedAt}`)}
      and ${t.record}#>>'{command,disposition,state}'=${t.disposition}
      and ${t.record}#>>'{operatorAudit,accountId}'=${t.operatorAccountId}::text
      and ${t.record}#>>'{operatorAudit,authorityFrameSha256}'=${t.authorityFrameSha256}
      and case when ${t.subjectKind}='adult_account' then
        ${t.record}#>>'{command,key,identity,accountId}'=${t.subjectId}::text
      else ${t.record}#>>'{command,key,identity,profileId}'=${t.subjectId}::text
        and ${t.record}#>>'{command,key,identity,creatorAccountSnapshotId}'=${t.creatorAccountSnapshotId}::text end
    ) is true`,
    ),
    check(
      'subject_domain_review_disposition_ck',
      sql`${t.disposition} in ('confirmed_for_generation','requires_resolution')`,
    ),
    check(
      'subject_domain_review_hashes_ck',
      sql`${hashCheck(sql`${t.requestHash}`)} and ${hashCheck(sql`${t.reviewScopeHash}`)}
    and ${hashCheck(sql`${t.beforeSnapshotHash}`)} and ${hashCheck(sql`${t.afterSnapshotHash}`)} and ${hashCheck(sql`${t.dispositionHash}`)}
    and ${hashCheck(sql`${t.authorityFrameSha256}`)} and ${hashCheck(sql`${t.recordHash}`)} and ${t.receiptHash}=${digest(
      [
        sql`'subject-domain-review-v1'`,
        sql`${t.receiptRef}::text`,
        sql`${t.subjectKind}`,
        sql`${t.subjectId}::text`,
        sql`${t.creatorAccountSnapshotId}::text`,
        utc6(sql`${t.authCreatedAt}`),
        sql`${t.domain}`,
        sql`${t.operationId}::text`,
        sql`${t.requestHash}`,
        sql`${t.reviewScopeHash}`,
        sql`${t.beforeSnapshotHash}`,
        sql`${t.afterSnapshotHash}`,
        sql`${t.dispositionHash}`,
        sql`${t.disposition}`,
        sql`${t.operatorAccountId}::text`,
        sql`${t.authorityFrameSha256}`,
        sql`${t.recordHash}`,
        utc6(sql`${t.acceptedAt}`),
      ],
    )}`,
    ),
  ],
)

/** Origem de UM domínio; não confere licença, byte/R2 verificado ou origem dos outros domínios. */
export const subjectDomainOrigins = members.table(
  'subject_domain_origins',
  {
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    storageOriginKey: storageOriginKeyColumn(),
    originInstitutionId: uuid('origin_institution_id'),
    originRegistrationId: uuid('origin_registration_id'),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    authCreatedAt: timestamp('auth_created_at', {
      withTimezone: true,
      precision: 6,
      mode: 'string',
    }).notNull(),
    domain: text('domain').$type<SubjectDomain>().notNull(),
    receiptRef: uuid('receipt_ref').notNull(),
    originKind: text('origin_kind').$type<'empty_initialization' | 'historical_review'>().notNull(),
    sourceKind: text('source_kind')
      .$type<
        | 'current_learning_actor'
        | 'school_learning_scope_v1'
        | 'guardian_subject_context_v1'
        | 'learner_materialization_v2'
        | 'own_parent_learning_v1'
        | 'own_parent_lesson_creation_v1'
        | 'subject_generation_review_v1'
      >()
      .notNull(),
    sourceFrameSha256: varchar('source_frame_sha256', { length: 64 }).notNull(),
    domainSnapshotHash: varchar('domain_snapshot_hash', { length: 64 }).notNull(),
    reviewReceiptRef: uuid('review_receipt_ref'),
    reviewReceiptHash: varchar('review_receipt_hash', { length: 64 }),
    reviewDisposition: text('review_disposition').$type<'confirmed_for_generation'>(),
    acceptedAt: timestamp('accepted_at', {
      withTimezone: true,
      precision: 6,
      mode: 'string',
    }).notNull(),
    originHash: varchar('origin_hash', { length: 64 }).notNull(),
  },
  (t) => [
    primaryKey({
      name: 'subject_domain_origins_pk',
      columns: [t.subjectKind, t.subjectId, t.storageOriginKey, t.authCreatedAt, t.domain],
    }),
    unique('subject_domain_origins_receipt_uq').on(t.receiptRef),
    unique('subject_domain_origins_binding_uq').on(
      t.subjectKind,
      t.subjectId,
      t.creatorAccountSnapshotId,
      t.authCreatedAt,
      t.domain,
      t.receiptRef,
      t.originHash,
    ),
    foreignKey({
      name: 'subject_domain_origins_generation_fk',
      columns: [t.subjectKind, t.subjectId, t.storageOriginKey, t.authCreatedAt],
      foreignColumns: [
        creationSubjectGenerations.subjectKind,
        creationSubjectGenerations.subjectId,
        creationSubjectGenerations.storageOriginKey,
        creationSubjectGenerations.authCreatedAt,
      ],
    })
      .onDelete('restrict')
      .onUpdate('restrict'),
    foreignKey({
      name: 'subject_domain_origins_review_fk',
      columns: [
        t.subjectKind,
        t.subjectId,
        t.creatorAccountSnapshotId,
        t.authCreatedAt,
        t.domain,
        t.reviewReceiptRef,
        t.reviewReceiptHash,
        t.reviewDisposition,
        t.domainSnapshotHash,
        t.sourceFrameSha256,
      ],
      foreignColumns: [
        subjectDomainReviewReceipts.subjectKind,
        subjectDomainReviewReceipts.subjectId,
        subjectDomainReviewReceipts.creatorAccountSnapshotId,
        subjectDomainReviewReceipts.authCreatedAt,
        subjectDomainReviewReceipts.domain,
        subjectDomainReviewReceipts.receiptRef,
        subjectDomainReviewReceipts.receiptHash,
        subjectDomainReviewReceipts.disposition,
        subjectDomainReviewReceipts.afterSnapshotHash,
        subjectDomainReviewReceipts.authorityFrameSha256,
      ],
    })
      .onDelete('restrict')
      .onUpdate('restrict'),
    foreignKey({
      name: 'subject_domain_origins_institution_fk',
      columns: [t.subjectId, t.institutionOriginSha256, t.authCreatedAt],
      foreignColumns: [
        canonicalLearnerProfiles.profileId,
        canonicalLearnerProfiles.institutionOriginSha256,
        canonicalLearnerProfiles.originAuthCreatedAt,
      ],
    }),
    check(
      'subject_domain_origins_institution_ck',
      sql`(
      (${t.creatorAccountSnapshotId} is not null and ${t.originInstitutionId} is null and ${t.originRegistrationId} is null and ${t.institutionOriginSha256} is null)
      or (${t.subjectKind}='learner_profile' and ${t.creatorAccountSnapshotId} is null and ${t.originKind}='empty_initialization'
        and ${t.originInstitutionId} is not null and ${t.originRegistrationId} is not null
        and ${t.institutionOriginSha256}=encode(sha256(convert_to(concat_ws(chr(10),'institution-learning-origin-v1',${t.originInstitutionId}::text,${t.originRegistrationId}::text,${utc6(sql`${t.authCreatedAt}`)}),'UTF8')),'hex'))
    ) is true`,
    ),
    check(
      'subject_domain_origins_kind_ck',
      sql`${t.subjectKind} in ('adult_account','learner_profile') and
    (${t.subjectKind}<>'adult_account' or ${t.creatorAccountSnapshotId}=${t.subjectId})`,
    ),
    check('subject_domain_origins_domain_ck', domainCheck(sql`${t.domain}`)),
    check(
      'subject_domain_origins_dates_ck',
      sql`isfinite(${t.authCreatedAt}) and isfinite(${t.acceptedAt}) and ${t.acceptedAt}>=${t.authCreatedAt}`,
    ),
    check(
      'subject_domain_origins_proof_ck',
      sql`(
    (${t.originKind}='empty_initialization' and ${t.sourceKind} in ('current_learning_actor','school_learning_scope_v1','guardian_subject_context_v1','learner_materialization_v2','own_parent_learning_v1','own_parent_lesson_creation_v1')
      and ${t.reviewReceiptRef} is null and ${t.reviewReceiptHash} is null and ${t.reviewDisposition} is null)
    or (${t.originKind}='historical_review' and ${t.sourceKind}='subject_generation_review_v1'
      and ${t.reviewReceiptRef} is not null and ${t.reviewReceiptHash} is not null and ${t.reviewDisposition}='confirmed_for_generation')
  ) is true`,
    ),
    check(
      'subject_domain_origins_purpose_ck',
      sql`(${t.sourceKind}<>'guardian_subject_context_v1' or ${t.domain}='parent_controls')
    and (${t.sourceKind}<>'school_learning_scope_v1' or ${t.subjectKind}='learner_profile')
    and (${t.sourceKind}<>'learner_materialization_v2' or ${t.subjectKind}='learner_profile')
    and (${t.sourceKind}<>'own_parent_learning_v1' or (${t.subjectKind}='adult_account' and ${t.domain} in ('curriculum','learning','certificates','gamification')))
    and (${t.sourceKind}<>'own_parent_lesson_creation_v1' or (${t.subjectKind}='adult_account' and ${t.domain}='creations'))`,
    ),
    check(
      'subject_domain_origins_hash_ck',
      sql`${hashCheck(sql`${t.sourceFrameSha256}`)} and ${hashCheck(sql`${t.domainSnapshotHash}`)}
    and ${t.originHash}=${digest([
      sql`'subject-domain-origin-v1'`,
      sql`${t.receiptRef}::text`,
      sql`${t.subjectKind}`,
      sql`${t.subjectId}::text`,
      sql`case when ${t.creatorAccountSnapshotId} is null then 'institution:' || ${t.originInstitutionId}::text || ':' || ${t.originRegistrationId}::text else ${t.creatorAccountSnapshotId}::text end`,
      utc6(sql`${t.authCreatedAt}`),
      sql`${t.domain}`,
      sql`${t.originKind}`,
      sql`${t.sourceKind}`,
      sql`${t.sourceFrameSha256}`,
      sql`${t.domainSnapshotHash}`,
      sql`coalesce(${t.reviewReceiptRef}::text,'-')`,
      sql`coalesce(${t.reviewReceiptHash},'-')`,
      sql`coalesce(${t.reviewDisposition},'-')`,
      utc6(sql`${t.acceptedAt}`),
    ])}`,
    ),
  ],
)

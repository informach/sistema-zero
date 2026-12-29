import { z } from 'zod'
import { Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { LearningEventDeliveryLifecycleSchema } from '../learning-identity/learning-event-delivery-lifecycle'
import { LearningStorageIdentitySchema } from '../learning-identity/storage-identity'

/** Cada domínio tem inventário próprio; a âncora de identidade não é uma origem de dados.
 * gamification inclui carteira, eventos, missões e league; não recebe prova file-only. */
export const SUBJECT_DOMAINS = [
  'gamification',
  'persona',
  'curriculum',
  'learning',
  'certificates',
  'parent_controls',
  'usage_time',
  'creations',
  'pensa',
  'conversations',
] as const
export const SubjectDomainSchema = z.enum(SUBJECT_DOMAINS)
export type SubjectDomain = z.infer<typeof SubjectDomainSchema>
export const SubjectDomainKeySchema = z
  .strictObject({
    identity: LearningStorageIdentitySchema,
    authCreatedAtUTC6: z.iso.datetime({ precision: 6 }),
    domain: SubjectDomainSchema,
  })
  .readonly()
export type SubjectDomainKey = z.infer<typeof SubjectDomainKeySchema>
export const SubjectDomainOriginProofSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('empty_initialization'),
      source: z.enum([
        'current_learning_actor',
        'school_learning_scope_v1',
        'guardian_subject_context_v1',
        'learner_materialization_v2',
        'own_parent_learning_v1',
        'own_parent_lesson_creation_v1',
      ]),
      sourceFrameSha256: Sha256Schema,
      domainSnapshotHash: Sha256Schema,
    }),
    z.strictObject({
      kind: z.literal('historical_review'),
      source: z.literal('subject_generation_review_v1'),
      sourceFrameSha256: Sha256Schema,
      domainSnapshotHash: Sha256Schema,
      reviewReceiptRef: IdentityUuidSchema,
      reviewReceiptHash: Sha256Schema,
      disposition: z.literal('confirmed_for_generation'),
    }),
  ])
  .readonly()
export type SubjectDomainOriginProof = z.infer<typeof SubjectDomainOriginProofSchema>
export const SubjectDomainOriginSchema = z
  .strictObject({
    source: z.literal('members-subject-domain-origin-v1'),
    key: SubjectDomainKeySchema,
    receiptRef: IdentityUuidSchema,
    proof: SubjectDomainOriginProofSchema,
    acceptedAtUTC6: z.iso.datetime({ precision: 6 }),
    originHash: Sha256Schema,
  })
  .superRefine((origin, ctx) => {
    if (Date.parse(origin.acceptedAtUTC6) < Date.parse(origin.key.authCreatedAtUTC6))
      ctx.addIssue({ code: 'custom', message: 'Origem anterior à geração factual.' })
    if (
      origin.proof.kind === 'empty_initialization' &&
      ((origin.proof.source === 'guardian_subject_context_v1' &&
        origin.key.domain !== 'parent_controls') ||
        (origin.proof.source === 'learner_materialization_v2' &&
          origin.key.identity.kind !== 'learner_profile') ||
        (origin.proof.source === 'school_learning_scope_v1' &&
          (origin.key.identity.kind !== 'learner_profile' ||
            !['learning', 'curriculum', 'gamification', 'creations', 'persona'].includes(
              origin.key.domain,
            ))) ||
        (origin.proof.source === 'own_parent_learning_v1' &&
          (origin.key.identity.kind !== 'adult_account' ||
            !['curriculum', 'learning', 'certificates', 'gamification'].includes(
              origin.key.domain,
            ))) ||
        (origin.proof.source === 'own_parent_lesson_creation_v1' &&
          (origin.key.identity.kind !== 'adult_account' || origin.key.domain !== 'creations')))
    )
      ctx.addIssue({
        code: 'custom',
        message: 'A finalidade da fonte não inicializa este domínio/sujeito.',
      })
  })
  .readonly()
export type SubjectDomainOrigin = z.infer<typeof SubjectDomainOriginSchema>
/** Campos ASCII validados, em ordem fixa; a expressão SQL usa a mesma concatenação por LF. */
export function canonicalSubjectDomainOrigin(input: Omit<SubjectDomainOrigin, 'originHash'>) {
  const value = SubjectDomainOriginSchema.parse({ ...input, originHash: '0'.repeat(64) }),
    identity = value.key.identity,
    proof = value.proof
  return [
    'subject-domain-origin-v1',
    value.receiptRef,
    identity.kind,
    identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    identity.kind === 'adult_account'
      ? identity.accountId
      : (identity.creatorAccountSnapshotId ??
        `institution:${identity.provenance.institutionId}:${identity.provenance.registrationId}`),
    value.key.authCreatedAtUTC6,
    value.key.domain,
    proof.kind,
    proof.source,
    proof.sourceFrameSha256,
    proof.domainSnapshotHash,
    proof.kind === 'historical_review' ? proof.reviewReceiptRef : '-',
    proof.kind === 'historical_review' ? proof.reviewReceiptHash : '-',
    proof.kind === 'historical_review' ? proof.disposition : '-',
    value.acceptedAtUTC6,
  ].join('\n')
}
const DigestSchema = Sha256Schema
const MetadataNamespaceSchema = z.enum(['adult_account', 'learner_profile', 'unclassified'])
/** O produtor confere o conjunto EXATO de tabelas do inventário versionado; nomes não conferem proveniência. */
export const SubjectDomainMetadataSnapshotSchema = z
  .strictObject({
    inventoryVersion: z.literal('subject-domain-inventory-v1'),
    key: SubjectDomainKeySchema,
    tables: z
      .array(
        z.strictObject({
          table: z.string().regex(/^members[.][a-z][a-z0-9_]{0,62}$/),
          rowCount: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
          rowsDigest: DigestSchema,
          origins: z
            .array(
              z.strictObject({
                namespace: MetadataNamespaceSchema,
                subjectId: IdentityUuidSchema.nullable(),
                creatorAccountSnapshotId: IdentityUuidSchema.nullable(),
                authCreatedAtUTC6: z.iso.datetime({ precision: 6 }).nullable(),
                rowCount: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
                rowsDigest: DigestSchema,
              }),
            )
            .max(10000),
        }),
      )
      .min(1)
      .max(200),
  })
  .superRefine((value, ctx) => {
    if (
      new Set(value.tables.map((table) => table.table)).size !== value.tables.length ||
      value.tables.some(
        (table) =>
          table.origins.reduce((count, origin) => count + origin.rowCount, 0) !== table.rowCount,
      )
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Inventário repetido ou contagens de origens incompletas.',
      })
  })
export const SubjectDomainReviewEvidenceSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    evidenceRef: IdentityUuidSchema,
    kind: z.literal('auth_target_facts'),
    original: LearningEventDeliveryLifecycleSchema,
  }),
  z.strictObject({
    evidenceRef: IdentityUuidSchema,
    kind: z.literal('persisted_source_metadata'),
    original: SubjectDomainMetadataSnapshotSchema,
  }),
  z.strictObject({
    evidenceRef: IdentityUuidSchema,
    kind: z.literal('recorded_generation_binding'),
    original: SubjectDomainOriginSchema,
  }),
])
const ReviewDispositionSchema = z.strictObject({
  state: z.enum(['confirmed_for_generation', 'requires_resolution']),
  rows: z
    .array(
      z.strictObject({
        table: z.string().regex(/^members[.][a-z][a-z0-9_]{0,62}$/),
        selectedRowsDigest: DigestSchema,
        selectedRowCount: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
        action: z.enum(['bind_to_generation', 'preserve_unresolved', 'exclude_foreign_namespace']),
        evidenceRefs: z.array(IdentityUuidSchema).min(1).max(200),
      }),
    )
    .min(1)
    .max(200),
})
/** Registro original fechado, privado e reconstruível. Não aceita documentos, SID/JWT ou payload livre. */
export const SubjectDomainReviewRecordSchema = z
  .strictObject({
    version: z.literal('subject-domain-review-record-v1'),
    command: z.strictObject({
      purpose: z.literal('subject_generation_review_v1'),
      operationId: IdentityUuidSchema,
      key: SubjectDomainKeySchema,
      expectedBeforeSnapshotHash: DigestSchema,
      disposition: ReviewDispositionSchema,
    }),
    before: SubjectDomainMetadataSnapshotSchema,
    after: SubjectDomainMetadataSnapshotSchema,
    evidence: z.array(SubjectDomainReviewEvidenceSchema).min(1).max(200),
    targetAuth: LearningEventDeliveryLifecycleSchema,
    operatorAudit: z.strictObject({
      accountId: IdentityUuidSchema,
      role: z.enum(['superadmin', 'admin']),
      userVersion: z.number().int().nonnegative().max(2147483647),
      authorityPurpose: z.literal('history_identity_inspection'),
      authorityFrameSha256: DigestSchema,
      sessionCorrelationHash: DigestSchema,
      checkedAt: z.iso.datetime(),
      validUntil: z.iso.datetime(),
    }),
  })
  .superRefine((record, ctx) => {
    const key = JSON.stringify(record.command.key)
    if (
      JSON.stringify(record.before.key) !== key ||
      JSON.stringify(record.after.key) !== key ||
      new Set(record.evidence.map((value) => value.evidenceRef)).size !== record.evidence.length ||
      record.evidence.some(
        (value) => value.kind !== 'auth_target_facts' && JSON.stringify(value.original.key) !== key,
      ) ||
      record.command.disposition.rows.some((row) =>
        row.evidenceRefs.some((ref) => !record.evidence.some((value) => value.evidenceRef === ref)),
      )
    )
      ctx.addIssue({ code: 'custom', message: 'Escopo ou referências de evidência divergentes.' })
    const identity = record.command.key.identity,
      facts = record.targetAuth.records[0],
      generation = record.command.key.authCreatedAtUTC6,
      matches =
        identity.kind === 'adult_account'
          ? facts?.kind === 'adult_account' &&
            facts.accountId === identity.accountId &&
            facts.account?.createdAt === generation
          : facts?.kind === 'learner_profile' &&
            facts.profileId === identity.profileId &&
            facts.profile?.creatorAccountSnapshotId === identity.creatorAccountSnapshotId &&
            facts.profile.createdAt === generation
    if (
      !matches ||
      record.targetAuth.records.length !== 1 ||
      record.targetAuth.request.operationId !== record.command.operationId ||
      [record.targetAuth, record.operatorAudit].some(
        (window) =>
          Date.parse(window.validUntil) <= Date.parse(window.checkedAt) ||
          Date.parse(window.validUntil) > Date.parse(window.checkedAt) + 2000,
      ) ||
      record.before.tables.some(
        (table) =>
          !record.after.tables.some((after) => after.table === table.table) ||
          record.command.disposition.rows
            .filter((row) => row.table === table.table)
            .reduce((count, row) => count + row.selectedRowCount, 0) !== table.rowCount,
      ) ||
      record.after.tables.length !== record.before.tables.length ||
      record.command.disposition.rows.some(
        (row) => !record.before.tables.some((table) => table.table === row.table),
      )
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Geração, janelas ou disposição integral divergentes.',
      })
  })
export type SubjectDomainReviewRecord = z.infer<typeof SubjectDomainReviewRecordSchema>
export function canonicalSubjectDomainReviewRecord(input: unknown) {
  return JSON.stringify(SubjectDomainReviewRecordSchema.parse(input))
}
export const SubjectDomainReviewReceiptSchema = z
  .strictObject({
    source: z.literal('members-subject-domain-review-v1'),
    key: SubjectDomainKeySchema,
    receiptRef: IdentityUuidSchema,
    operationId: IdentityUuidSchema,
    requestHash: Sha256Schema,
    reviewScopeHash: Sha256Schema,
    beforeSnapshotHash: Sha256Schema,
    afterSnapshotHash: Sha256Schema,
    dispositionHash: Sha256Schema,
    disposition: z.enum(['confirmed_for_generation', 'requires_resolution']),
    operatorAccountId: IdentityUuidSchema,
    authorityFrameSha256: Sha256Schema,
    record: SubjectDomainReviewRecordSchema,
    recordHash: Sha256Schema,
    acceptedAtUTC6: z.iso.datetime({ precision: 6 }),
    receiptHash: Sha256Schema,
  })
  .superRefine((receipt, ctx) => {
    const record = receipt.record
    if (
      JSON.stringify(receipt.key) !== JSON.stringify(record.command.key) ||
      receipt.operationId !== record.command.operationId ||
      receipt.beforeSnapshotHash !== record.command.expectedBeforeSnapshotHash ||
      receipt.disposition !== record.command.disposition.state ||
      receipt.operatorAccountId !== record.operatorAudit.accountId ||
      receipt.authorityFrameSha256 !== record.operatorAudit.authorityFrameSha256 ||
      Date.parse(receipt.acceptedAtUTC6) < Date.parse(receipt.key.authCreatedAtUTC6) ||
      [record.targetAuth, record.operatorAudit].some(
        (window) =>
          Date.parse(receipt.acceptedAtUTC6) < Date.parse(window.checkedAt) ||
          Date.parse(receipt.acceptedAtUTC6) >= Date.parse(window.validUntil),
      )
    )
      ctx.addIssue({ code: 'custom', message: 'O recibo diverge do registro original da revisão.' })
  })
  .readonly()
export type SubjectDomainReviewReceipt = z.infer<typeof SubjectDomainReviewReceiptSchema>
export function canonicalSubjectDomainReviewReceipt(
  input: Omit<SubjectDomainReviewReceipt, 'receiptHash'>,
) {
  const value = SubjectDomainReviewReceiptSchema.parse({ ...input, receiptHash: '0'.repeat(64) }),
    identity = value.key.identity
  return [
    'subject-domain-review-v1',
    value.receiptRef,
    identity.kind,
    identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    identity.kind === 'adult_account' ? identity.accountId : identity.creatorAccountSnapshotId,
    value.key.authCreatedAtUTC6,
    value.key.domain,
    value.operationId,
    value.requestHash,
    value.reviewScopeHash,
    value.beforeSnapshotHash,
    value.afterSnapshotHash,
    value.dispositionHash,
    value.disposition,
    value.operatorAccountId,
    value.authorityFrameSha256,
    value.recordHash,
    value.acceptedAtUTC6,
  ].join('\n')
}

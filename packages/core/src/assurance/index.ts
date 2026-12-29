import { z } from 'zod'
import { CONSENT_PURPOSES } from '../consents'
import { InstantSchema, PolicyVersionSchema, Sha256Schema, VersionSchema } from '../contracts'
import { AgeAssuranceDecisionSchema, FamilyPageRequestSchema } from '../family-identity'
import { IdentityUuidSchema } from '../identity'

export const ASSURANCE_PURPOSES = [
  'educational_access',
  'profile_administration',
  'guardian_transfer',
  'profile_claim',
  ...CONSENT_PURPOSES,
] as const
export const AssurancePurposeSchema = z.enum(ASSURANCE_PURPOSES)
export type AssurancePurpose = z.infer<typeof AssurancePurposeSchema>
export const AssuranceSubjectSchema = AgeAssuranceDecisionSchema.shape.subject
export const AssuranceAgeBandSchema = AgeAssuranceDecisionSchema.shape.ageBand.unwrap()
export const ASSURANCE_METHODS = ['declared_age', 'manual_age_review'] as const
export const AssuranceMethodKindSchema = z.enum(ASSURANCE_METHODS)
export type AssuranceMethodKind = z.infer<typeof AssuranceMethodKindSchema>
/** Responsibility and age are distinct declarations; this never asserts verified age. */
export const InitialProfileAgeDeclarationSchema = z
  .strictObject({
    policyId: IdentityUuidSchema,
    policyVersion: PolicyVersionSchema,
    methodRef: IdentityUuidSchema,
    reviewedBodySha256: Sha256Schema,
    confirmation: z.literal('i_declare_birth_date_for_this_child'),
  })
  .readonly()
export type InitialProfileAgeDeclaration = z.infer<typeof InitialProfileAgeDeclarationSchema>
export const ASSURANCE_OUTCOMES = ['declared', 'verified', 'inconclusive'] as const
export const AssuranceRulesSchema = z
  .strictObject({
    methods: z
      .array(AssuranceMethodKindSchema)
      .min(1)
      .max(ASSURANCE_METHODS.length)
      .refine((methods) => new Set(methods).size === methods.length, 'Método repetido.'),
    allowedAgeBands: z
      .array(AssuranceAgeBandSchema)
      .min(1)
      .max(4)
      .refine((bands) => new Set(bands).size === bands.length, 'Faixa repetida.'),
    maxValiditySeconds: z.number().int().min(60).max(31_536_000),
    onInconclusive: z.enum(['deny', 'restricted_education']),
    rationale: z.string().trim().min(20).max(8_000),
  })
  .readonly()
export type AssuranceRules = z.infer<typeof AssuranceRulesSchema>

export const CreateAssurancePolicyCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    purpose: AssurancePurposeSchema,
    subjectKind: z.enum(['account', 'profile']),
    policyVersion: PolicyVersionSchema,
    rules: AssuranceRulesSchema,
  })
  .superRefine((command, context) => {
    if (
      command.rules.onInconclusive === 'restricted_education' &&
      (command.purpose !== 'educational_access' || command.subjectKind !== 'profile')
    )
      context.addIssue({
        code: 'custom',
        path: ['rules', 'onInconclusive'],
        message: 'Somente a finalidade educacional do perfil admite estudo restrito.',
      })
  })
  .readonly()
export type CreateAssurancePolicyCommand = z.infer<typeof CreateAssurancePolicyCommandSchema>

export const AssurancePolicyPublicationReceiptSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    requestId: IdentityUuidSchema,
    policyId: IdentityUuidSchema,
    bodySha256: Sha256Schema,
    reviewedBy: IdentityUuidSchema,
    reviewedAt: InstantSchema,
    previousPolicyId: IdentityUuidSchema.nullable(),
  })
  .readonly()
export type AssurancePolicyPublicationReceipt = z.infer<
  typeof AssurancePolicyPublicationReceiptSchema
>
export const AssurancePolicyDocumentSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    purpose: AssurancePurposeSchema,
    subjectKind: z.enum(['account', 'profile']),
    policyVersion: PolicyVersionSchema,
    rules: AssuranceRulesSchema,
    bodySha256: Sha256Schema,
    state: z.enum(['draft', 'published', 'withdrawn']),
    methods: z
      .array(z.strictObject({ id: IdentityUuidSchema, kind: AssuranceMethodKindSchema }).readonly())
      .min(1)
      .max(2)
      .readonly(),
    createdBy: IdentityUuidSchema,
    createdAt: InstantSchema,
    publication: AssurancePolicyPublicationReceiptSchema.nullable(),
  })
  .superRefine((document, context) => {
    if ((document.state === 'draft') !== (document.publication === null))
      context.addIssue({
        code: 'custom',
        path: ['publication'],
        message: 'Estado sem revisão correspondente.',
      })
    if (
      document.publication &&
      (document.publication.policyId !== document.id ||
        document.publication.bodySha256 !== document.bodySha256 ||
        Date.parse(document.publication.reviewedAt) < Date.parse(document.createdAt))
    )
      context.addIssue({
        code: 'custom',
        path: ['publication'],
        message: 'Revisão de outra política.',
      })
    if (
      document.methods.length !== document.rules.methods.length ||
      new Set(document.methods.map((method) => method.id)).size !== document.methods.length ||
      new Set(document.methods.map((method) => method.kind)).size !== document.methods.length ||
      document.methods.some((method) => !document.rules.methods.includes(method.kind))
    )
      context.addIssue({
        code: 'custom',
        path: ['methods'],
        message: 'Métodos não correspondem às regras revisadas.',
      })
    const checked = CreateAssurancePolicyCommandSchema.safeParse({
      requestId: document.id,
      purpose: document.purpose,
      subjectKind: document.subjectKind,
      policyVersion: document.policyVersion,
      rules: document.rules,
    })
    if (!checked.success)
      context.addIssue({
        code: 'custom',
        path: ['rules'],
        message: 'Regras inconsistentes com a finalidade.',
      })
  })
  .readonly()
export type AssurancePolicyDocument = z.infer<typeof AssurancePolicyDocumentSchema>

export const AssurancePolicyFilterSchema = FamilyPageRequestSchema.extend({
  purpose: AssurancePurposeSchema.optional(),
  subjectKind: z.enum(['account', 'profile']).optional(),
  state: z.enum(['draft', 'published', 'withdrawn']).optional(),
}).readonly()
export type AssurancePolicyFilter = z.infer<typeof AssurancePolicyFilterSchema>
export const AssurancePolicyPageSchema = z
  .strictObject({
    policies: z.array(AssurancePolicyDocumentSchema).max(100).readonly(),
    nextCursor: IdentityUuidSchema.nullable(),
  })
  .readonly()
export type AssurancePolicyPage = z.infer<typeof AssurancePolicyPageSchema>
export const AssurancePolicyInspectionSchema = z
  .strictObject({
    document: AssurancePolicyDocumentSchema,
    currentPolicyId: IdentityUuidSchema.nullable(),
  })
  .readonly()
export type AssurancePolicyInspection = z.infer<typeof AssurancePolicyInspectionSchema>

export const PublishAssurancePolicyCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    policyId: IdentityUuidSchema,
    expectedPublishedPolicyId: IdentityUuidSchema.nullable(),
    reviewedBodySha256: Sha256Schema,
    confirmation: z.literal('reviewed_policy_rules'),
  })
  .readonly()
export type PublishAssurancePolicyCommand = z.infer<typeof PublishAssurancePolicyCommandSchema>
export const ASSURANCE_WITHDRAW_REASONS = ['correction', 'normative_review', 'retired'] as const
export const WithdrawAssurancePolicyCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    policyId: IdentityUuidSchema,
    expectedBodySha256: Sha256Schema,
    reason: z.enum(ASSURANCE_WITHDRAW_REASONS),
  })
  .readonly()
export type WithdrawAssurancePolicyCommand = z.infer<typeof WithdrawAssurancePolicyCommandSchema>

export const RecordAgeAssessmentCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    subject: AssuranceSubjectSchema,
    expectedProfileAgeVersion: VersionSchema.nullable(),
    policyId: IdentityUuidSchema,
    methodRef: IdentityUuidSchema,
    outcome: z.enum(ASSURANCE_OUTCOMES),
    ageBand: AssuranceAgeBandSchema.nullable(),
    expiresAt: InstantSchema,
    reviewNote: z.string().trim().min(20).max(2_000),
  })
  .superRefine((command, context) => {
    if ((command.subject.kind === 'profile') !== (command.expectedProfileAgeVersion !== null))
      context.addIssue({
        code: 'custom',
        path: ['expectedProfileAgeVersion'],
        message: 'Versão obrigatória somente para perfil.',
      })
    if (command.outcome === 'verified' && command.ageBand === null)
      context.addIssue({
        code: 'custom',
        path: ['ageBand'],
        message: 'Avaliação confirmada exige faixa apurada.',
      })
  })
  .readonly()
export type RecordAgeAssessmentCommand = z.infer<typeof RecordAgeAssessmentCommandSchema>

export const RevokeAgeAssessmentCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    assessmentId: IdentityUuidSchema,
    reason: z.enum(['incorrect_evidence', 'subject_request', 'policy_review']),
  })
  .readonly()
export type RevokeAgeAssessmentCommand = z.infer<typeof RevokeAgeAssessmentCommandSchema>

export const AgeQualificationSelectionSchema = z
  .strictObject({
    subject: AssuranceSubjectSchema,
    purpose: AssurancePurposeSchema,
  })
  .readonly()

/** Qualification of age only: never grants guardianship, consent, a session or a paid resource. */
export const AssuranceQualificationSchema = z
  .discriminatedUnion('status', [
    z.strictObject({
      status: z.literal('confirmed'),
      assessment: AgeAssuranceDecisionSchema,
      validUntil: InstantSchema,
    }),
    z.strictObject({
      status: z.literal('restricted_education'),
      assessment: AgeAssuranceDecisionSchema,
      validUntil: InstantSchema,
    }),
    z.strictObject({
      status: z.literal('regularization_required'),
      reason: z.enum([
        'missing',
        'inconclusive',
        'expired',
        'revoked',
        'subject_changed',
        'policy_changed',
        'age_band_not_covered',
      ]),
    }),
    z.strictObject({
      status: z.literal('temporarily_unavailable'),
      reason: z.enum(['policy_unavailable', 'assessment_unavailable']),
    }),
  ])
  .superRefine((qualification, context) => {
    if (qualification.status !== 'confirmed' && qualification.status !== 'restricted_education')
      return
    const assessment = qualification.assessment
    if (
      (qualification.status === 'confirmed' && assessment.state !== 'confirmed') ||
      (qualification.status === 'restricted_education' &&
        (assessment.state !== 'inconclusive' ||
          assessment.confidence !== 'insufficient' ||
          assessment.purpose !== 'educational_access' ||
          assessment.subject.kind !== 'profile'))
    )
      context.addIssue({
        code: 'custom',
        path: ['assessment'],
        message: 'Qualificação contradiz a avaliação.',
      })
    if (
      Date.parse(qualification.validUntil) > Date.parse(assessment.expiresAt) ||
      Date.parse(qualification.validUntil) <= Date.parse(assessment.assessedAt)
    )
      context.addIssue({
        code: 'custom',
        path: ['validUntil'],
        message: 'Qualificação fora da validade da avaliação.',
      })
  })
  .readonly()
export type AssuranceQualification = z.infer<typeof AssuranceQualificationSchema>

/** Private administrative case, obtained from current Auth facts rather than typed identifiers. */
export const AgeAssessmentReviewSchema = z
  .strictObject({
    subject: AssuranceSubjectSchema,
    purpose: AssurancePurposeSchema,
    label: z.string().trim().min(1).max(300),
    readAt: InstantSchema,
    profileAgeVersion: VersionSchema.nullable(),
    declaredAgeBand: AssuranceAgeBandSchema.nullable(),
    policy: AssurancePolicyDocumentSchema.nullable(),
    qualification: AssuranceQualificationSchema,
    latest: z
      .strictObject({
        assessment: AgeAssuranceDecisionSchema,
        policyId: IdentityUuidSchema,
        profileAgeVersion: VersionSchema.nullable(),
        recordedBy: IdentityUuidSchema,
        requestId: IdentityUuidSchema,
      })
      .readonly()
      .nullable(),
  })
  .superRefine((review, context) => {
    const matches = (subject: z.infer<typeof AssuranceSubjectSchema>) =>
      subject.kind === review.subject.kind &&
      (subject.kind === 'profile' && review.subject.kind === 'profile'
        ? subject.profileId === review.subject.profileId
        : subject.kind === 'account' &&
          review.subject.kind === 'account' &&
          subject.accountId === review.subject.accountId)
    if (
      (review.subject.kind === 'profile') !== (review.profileAgeVersion !== null) ||
      (review.subject.kind === 'account' && review.declaredAgeBand !== null)
    )
      context.addIssue({
        code: 'custom',
        path: ['subject'],
        message: 'Cadastro incompatível com o sujeito.',
      })
    if (
      review.policy &&
      (review.policy.state !== 'published' ||
        review.policy.purpose !== review.purpose ||
        review.policy.subjectKind !== review.subject.kind)
    )
      context.addIssue({
        code: 'custom',
        path: ['policy'],
        message: 'Política fora da finalidade atual.',
      })
    if (
      review.latest &&
      (!matches(review.latest.assessment.subject) ||
        review.latest.assessment.purpose !== review.purpose ||
        (review.subject.kind === 'profile') !== (review.latest.profileAgeVersion !== null))
    )
      context.addIssue({ code: 'custom', path: ['latest'], message: 'Avaliação fora do caso.' })
    const qualification = review.qualification
    if (
      (qualification.status === 'confirmed' || qualification.status === 'restricted_education') &&
      (!matches(qualification.assessment.subject) ||
        qualification.assessment.purpose !== review.purpose ||
        !review.policy ||
        qualification.assessment.policyVersion !== review.policy.policyVersion ||
        qualification.assessment.id !== review.latest?.assessment.id)
    )
      context.addIssue({
        code: 'custom',
        path: ['qualification'],
        message: 'Qualificação fora do caso atual.',
      })
  })
  .readonly()
export type AgeAssessmentReview = z.infer<typeof AgeAssessmentReviewSchema>

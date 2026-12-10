import { z } from 'zod'
import { InstantSchema, PolicyVersionSchema, Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/** Finalidades distintas: nenhuma autorização de voz implica câmera, transmissão ou gravação. */
export const CONSENT_PURPOSES = [
  'learning_followup',
  'community_participation',
  'social_publication',
  'voice_messages',
  'conversational_ai',
  'live_microphone',
  'live_camera',
  'live_transmission',
  'live_recording',
  /**
   * Ajuda do suporte na área da criança (08/12/2026, texto aprovado pela direção): com ela
   * vigente, a sessão de suporte entra no perfil da criança só para olhar, por até 30 minutos.
   * Contexto `platform`. O suporte nunca a concede (`CONSENT_SUPPORT_ALLOW_FORBIDDEN`).
   */
  'support_access',
] as const
export const ConsentPurposeSchema = z.enum(CONSENT_PURPOSES)
export type ConsentPurpose = z.infer<typeof ConsentPurposeSchema>
export const CONSENT_CONTEXT_KINDS = ['platform', 'workshop_session', 'institution'] as const
export const ConsentContextKindSchema = z.enum(CONSENT_CONTEXT_KINDS)
export const ConsentContextSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('platform') }),
    z.strictObject({ kind: z.literal('workshop_session'), sessionId: IdentityUuidSchema }),
    z.strictObject({ kind: z.literal('institution'), institutionId: IdentityUuidSchema }),
  ])
  .readonly()
export type ConsentContext = z.infer<typeof ConsentContextSchema>
export function consentContextKey(context: ConsentContext): string {
  const value = ConsentContextSchema.parse(context)
  switch (value.kind) {
    case 'platform':
      return 'platform'
    case 'workshop_session':
      return `workshop_session:${value.sessionId}`
    case 'institution':
      return `institution:${value.institutionId}`
  }
}
export const ConsentAuthorKindSchema = z.enum(['guardian', 'adult_learner'])
export type ConsentAuthorKind = z.infer<typeof ConsentAuthorKindSchema>
export const ConsentPolicySchema = z
  .strictObject({
    id: IdentityUuidSchema,
    purpose: ConsentPurposeSchema,
    contextKind: ConsentContextKindSchema,
    /** Ausente nas versões anteriores: texto dirigido ao responsável. */
    authorKind: ConsentAuthorKindSchema.optional(),
    policyVersion: PolicyVersionSchema,
    textVersion: PolicyVersionSchema,
    textSha256: Sha256Schema,
    state: z.enum(['draft', 'published', 'withdrawn']),
  })
  .readonly()
export type ConsentPolicy = z.infer<typeof ConsentPolicySchema>
const ConsentDecisionBodySchema = z.strictObject({
  id: IdentityUuidSchema,
  profileId: IdentityUuidSchema,
  userId: IdentityUuidSchema,
  purpose: ConsentPurposeSchema,
  context: ConsentContextSchema,
  decision: z.enum(['allow', 'deny', 'withdraw']),
  sequence: VersionSchema,
  policyId: IdentityUuidSchema,
  policyVersion: PolicyVersionSchema,
  textVersion: PolicyVersionSchema,
  textSha256: Sha256Schema,
  replacesDecisionId: IdentityUuidSchema.nullable(),
  createdAt: InstantSchema,
  expiresAt: InstantSchema.nullable(),
})
export const GuardianConsentDecisionSchema = ConsentDecisionBodySchema.extend({
  guardianAuthorizationVersion: VersionSchema,
  authorityDecisionRef: IdentityUuidSchema,
})
export type GuardianConsentDecision = z.infer<typeof GuardianConsentDecisionSchema>
export const AdultLearnerConsentDecisionSchema = ConsentDecisionBodySchema.extend({
  guardianAuthorizationVersion: z.null(),
  authorityDecisionRef: z.null(),
  ownerAuthorizationVersion: VersionSchema,
})
export type AdultLearnerConsentDecision = z.infer<typeof AdultLearnerConsentDecisionSchema>
export const ConsentDecisionSchema = z
  .union([GuardianConsentDecisionSchema, AdultLearnerConsentDecisionSchema])
  .superRefine((value, ctx) => {
    if (
      value.replacesDecisionId === value.id ||
      (value.decision === 'withdraw' && value.replacesDecisionId === null)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['replacesDecisionId'],
        message: 'Substituição inválida.',
      })
    if (value.decision !== 'allow' && value.expiresAt !== null)
      ctx.addIssue({
        code: 'custom',
        path: ['expiresAt'],
        message: 'Negativa e retirada não expiram silenciosamente.',
      })
    if (value.expiresAt !== null && Date.parse(value.expiresAt) <= Date.parse(value.createdAt))
      ctx.addIssue({ code: 'custom', path: ['expiresAt'], message: 'Prazo inválido.' })
  })
  .readonly()
export type ConsentDecision = z.infer<typeof ConsentDecisionSchema>
export const RecordConsentCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    purpose: ConsentPurposeSchema,
    context: ConsentContextSchema,
    decision: z.enum(['allow', 'deny', 'withdraw']),
    expectedSequence: z.number().int().min(0).max(2_147_483_646),
    replacesDecisionId: IdentityUuidSchema.nullable(),
    policyId: IdentityUuidSchema,
  })
  .superRefine((value, ctx) => {
    if (
      (value.expectedSequence === 0) !== (value.replacesDecisionId === null) ||
      (value.decision === 'withdraw' && value.replacesDecisionId === null)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['replacesDecisionId'],
        message: 'Referência e sequência incompatíveis.',
      })
  })
  .readonly()
export type RecordConsentCommand = z.infer<typeof RecordConsentCommandSchema>
export const CurrentConsentGuardianSchema = z
  .strictObject({
    userId: IdentityUuidSchema,
    authorizationVersion: VersionSchema,
    authorityDecisionRef: IdentityUuidSchema,
  })
  .readonly()
export type CurrentConsentGuardian = z.infer<typeof CurrentConsentGuardianSchema>
export const CurrentConsentOwnerSchema = z.strictObject({
  userId: IdentityUuidSchema,
  authorizationVersion: VersionSchema,
})
export type CurrentConsentOwner = z.infer<typeof CurrentConsentOwnerSchema>
export const ConsentSelectionSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    purpose: ConsentPurposeSchema,
    context: ConsentContextSchema,
  })
  .readonly()
export type ConsentSelection = z.infer<typeof ConsentSelectionSchema>
const consentReasonByState = {
  allowed: 'current_consent',
  denied: 'negative_decision',
  pending: 'missing_consent',
  temporarily_unavailable: 'policy_unavailable',
} as const
const ConsentStateSchema = z.enum(['allowed', 'denied', 'pending', 'temporarily_unavailable'])
const ConsentReasonSchema = z.enum([
  'current_consent',
  'negative_decision',
  'missing_consent',
  'policy_unavailable',
])
export const CurrentConsentStateSchema = z
  .strictObject({
    selection: ConsentSelectionSchema,
    state: ConsentStateSchema,
    reason: ConsentReasonSchema,
    decisionRefs: z.array(IdentityUuidSchema).max(1_000).readonly(),
    validUntil: InstantSchema,
  })
  .superRefine((value, ctx) => {
    if (
      value.reason !== consentReasonByState[value.state] ||
      (value.state === 'allowed' || value.state === 'denied') !== value.decisionRefs.length > 0 ||
      new Set(value.decisionRefs).size !== value.decisionRefs.length
    )
      ctx.addIssue({
        code: 'custom',
        path: ['state'],
        message: 'Decisão de consentimento inconsistente.',
      })
  })
  .readonly()
export type CurrentConsentState = z.infer<typeof CurrentConsentStateSchema>
export type ConsentResolution = Readonly<Omit<CurrentConsentState, 'selection' | 'validUntil'>>

/** Fonte familiar apenas: não concede licença, vínculo, publicação ou autorização de operação. */
export function resolveCurrentConsent(input: {
  selection: ConsentSelection
  policy: ConsentPolicy | null
  decisions: readonly ConsentDecision[]
  guardians: readonly CurrentConsentGuardian[]
  authorKind?: ConsentAuthorKind
  owner?: CurrentConsentOwner
  now: Date
}): ConsentResolution {
  const selection = ConsentSelectionSchema.parse(input.selection)
  const owner = input.owner ? CurrentConsentOwnerSchema.parse(input.owner) : null
  const authorKind = input.authorKind ?? (owner ? 'adult_learner' : 'guardian')
  if (owner && authorKind !== 'adult_learner')
    throw new Error('Autoridade de consentimento incompatível.')
  if (!Number.isFinite(input.now.getTime())) throw new Error('Relógio de consentimento inválido.')
  const key = consentContextKey(selection.context),
    now = input.now.getTime()
  const latest = new Map<string, ConsentDecision>()
  for (const raw of input.decisions) {
    const record = ConsentDecisionSchema.parse(raw),
      recordKey = consentContextKey(record.context)
    if (
      record.profileId !== selection.profileId ||
      record.purpose !== selection.purpose ||
      (recordKey !== key && recordKey !== 'platform')
    )
      throw new Error('Decisão fora do escopo de consentimento.')
    const ownDecision = 'ownerAuthorizationVersion' in record
    // A negativa do responsável continua protegendo a criança. Depois da autonomia, somente
    // decisões do titular atual se aplicam; histórico parental nunca vira aceite ou veto adulto.
    if (
      authorKind === 'adult_learner' ? !ownDecision || record.userId !== owner?.userId : ownDecision
    )
      continue
    if (Date.parse(record.createdAt) > now) throw new Error('Decisão de consentimento no futuro.')
    const decisionKey = `${record.userId}:${recordKey}`,
      previous = latest.get(decisionKey)
    if (previous?.sequence === record.sequence && previous.id !== record.id)
      throw new Error('Sequência de consentimento conflitante.')
    if (!previous || record.sequence > previous.sequence) latest.set(decisionKey, record)
  }
  const negative = [...latest.values()].filter((record) => record.decision === 'deny')
  // Negativa não depende de o autor continuar ativo; não sumir durante disputa ou atualização do texto.
  if (negative.length)
    return {
      state: 'denied',
      reason: 'negative_decision',
      decisionRefs: negative.map((record) => record.id).sort(),
    }
  const policy = input.policy === null ? null : ConsentPolicySchema.parse(input.policy)
  if (
    policy?.state !== 'published' ||
    policy.purpose !== selection.purpose ||
    policy.contextKind !== selection.context.kind ||
    (policy.authorKind ?? 'guardian') !== authorKind
  )
    return { state: 'temporarily_unavailable', reason: 'policy_unavailable', decisionRefs: [] }
  const guardians = new Map(
    input.guardians.map((raw) => {
      const guardian = CurrentConsentGuardianSchema.parse(raw)
      return [guardian.userId, guardian] as const
    }),
  )
  const accepted = [...latest.values()].filter((record) => {
    const guardian = guardians.get(record.userId)
    const currentAuthority =
      'ownerAuthorizationVersion' in record
        ? owner !== null &&
          record.userId === owner.userId &&
          record.ownerAuthorizationVersion === owner.authorizationVersion
        : guardian !== undefined &&
          guardian.authorizationVersion === record.guardianAuthorizationVersion &&
          guardian.authorityDecisionRef === record.authorityDecisionRef
    return (
      record.decision === 'allow' &&
      consentContextKey(record.context) === key &&
      (record.expiresAt === null || Date.parse(record.expiresAt) > now) &&
      currentAuthority &&
      record.policyId === policy.id &&
      record.policyVersion === policy.policyVersion &&
      record.textVersion === policy.textVersion &&
      record.textSha256 === policy.textSha256
    )
  })
  return accepted.length
    ? {
        state: 'allowed',
        reason: 'current_consent',
        decisionRefs: accepted.map((record) => record.id).sort(),
      }
    : { state: 'pending', reason: 'missing_consent', decisionRefs: [] }
}

const ConsentTextBodySchema = z
  .string()
  .transform((value) => value.replace(/\r\n?/g, '\n').trim())
  .pipe(z.string().min(1).max(20_000))
export const CreateConsentPolicyCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    purpose: ConsentPurposeSchema,
    contextKind: ConsentContextKindSchema,
    authorKind: ConsentAuthorKindSchema.optional(),
    policyVersion: PolicyVersionSchema,
    textVersion: PolicyVersionSchema,
    textBody: ConsentTextBodySchema,
  })
  .readonly()
export type CreateConsentPolicyCommand = z.infer<typeof CreateConsentPolicyCommandSchema>
export const PublishConsentPolicyCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    policyId: IdentityUuidSchema,
    expectedCurrentPolicyId: IdentityUuidSchema.nullable(),
    textSha256: Sha256Schema,
    reviewed: z.literal(true),
  })
  .readonly()
export type PublishConsentPolicyCommand = z.infer<typeof PublishConsentPolicyCommandSchema>
export const ConsentPolicyDocumentSchema = z
  .strictObject({
    policy: ConsentPolicySchema,
    textBody: ConsentTextBodySchema,
    createdBy: IdentityUuidSchema,
    createdAt: InstantSchema,
    publication: z
      .strictObject({
        id: IdentityUuidSchema,
        publishedBy: IdentityUuidSchema,
        publishedAt: InstantSchema,
      })
      .readonly()
      .nullable(),
  })
  .superRefine((value, ctx) => {
    if ((value.policy.state === 'draft') !== (value.publication === null))
      ctx.addIssue({
        code: 'custom',
        path: ['publication'],
        message: 'Publicação incompatível com o estado.',
      })
  })
  .readonly()
export type ConsentPolicyDocument = z.infer<typeof ConsentPolicyDocumentSchema>
export const ConsentPolicyPublicationReceiptSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    requestId: IdentityUuidSchema,
    policyId: IdentityUuidSchema,
    textSha256: Sha256Schema,
    reviewedBy: IdentityUuidSchema,
    publishedAt: InstantSchema,
    previousPolicyId: IdentityUuidSchema.nullable(),
  })
  .readonly()
export type ConsentPolicyPublicationReceipt = z.infer<typeof ConsentPolicyPublicationReceiptSchema>

export const CONSENT_POLICY_WITHDRAW_REASONS = [
  'text_correction',
  'policy_change',
  'safety_review',
  'publication_error',
] as const
export const WithdrawConsentPolicyCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    policyId: IdentityUuidSchema,
    textSha256: Sha256Schema,
    reason: z.enum(CONSENT_POLICY_WITHDRAW_REASONS),
  })
  .readonly()
export type WithdrawConsentPolicyCommand = z.infer<typeof WithdrawConsentPolicyCommandSchema>
export const ConsentPolicyWithdrawalReceiptSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    requestId: IdentityUuidSchema,
    policyId: IdentityUuidSchema,
    textSha256: Sha256Schema,
    withdrawnBy: IdentityUuidSchema,
    withdrawnAt: InstantSchema,
    reason: z.enum(CONSENT_POLICY_WITHDRAW_REASONS),
  })
  .readonly()
export type ConsentPolicyWithdrawalReceipt = z.infer<typeof ConsentPolicyWithdrawalReceiptSchema>
export const ConsentPolicyInspectionSchema = z
  .strictObject({
    document: ConsentPolicyDocumentSchema,
    currentPolicyId: IdentityUuidSchema.nullable(),
    withdrawal: ConsentPolicyWithdrawalReceiptSchema.nullable(),
  })
  .superRefine((value, ctx) => {
    const { policy } = value.document
    if ((policy.state === 'published') !== (value.currentPolicyId === policy.id))
      ctx.addIssue({
        code: 'custom',
        path: ['currentPolicyId'],
        message: 'Versão atual incompatível com o documento.',
      })
    if (
      value.withdrawal &&
      (policy.state !== 'withdrawn' ||
        value.withdrawal.policyId !== policy.id ||
        value.withdrawal.textSha256 !== policy.textSha256)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['withdrawal'],
        message: 'Retirada fora da versão exibida.',
      })
  })
  .readonly()
export type ConsentPolicyInspection = z.infer<typeof ConsentPolicyInspectionSchema>
export const ConsentPolicyPageSchema = z
  .strictObject({
    policies: z.array(ConsentPolicyDocumentSchema).max(100).readonly(),
    nextCursor: IdentityUuidSchema.nullable(),
  })
  .readonly()
export type ConsentPolicyPage = z.infer<typeof ConsentPolicyPageSchema>

/** Vista do responsável: sem identidade/prova de outro guardião nem metadados administrativos. */
export const ParentConsentReviewSchema = z
  .strictObject({
    selection: ConsentSelectionSchema,
    policy: z
      .strictObject({
        id: IdentityUuidSchema,
        purpose: ConsentPurposeSchema,
        contextKind: ConsentContextKindSchema,
        policyVersion: PolicyVersionSchema,
        textVersion: PolicyVersionSchema,
        textSha256: Sha256Schema,
        textBody: ConsentTextBodySchema,
      })
      .readonly()
      .nullable(),
    ownDecision: z
      .strictObject({
        id: IdentityUuidSchema,
        decision: z.enum(['allow', 'deny', 'withdraw']),
        sequence: VersionSchema,
        policyId: IdentityUuidSchema,
        policyVersion: PolicyVersionSchema,
        textVersion: PolicyVersionSchema,
        createdAt: InstantSchema,
        expiresAt: InstantSchema.nullable(),
      })
      .readonly()
      .nullable(),
    effective: z
      .strictObject({
        state: ConsentStateSchema,
        reason: ConsentReasonSchema,
      })
      .readonly(),
    custody: z.enum(['family_account', 'recovery_pending']),
    blockedByGeneralDecision: z.boolean(),
    reauthenticationRequired: z.boolean(),
    canAllow: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (
      value.policy &&
      (value.policy.purpose !== value.selection.purpose ||
        value.policy.contextKind !== value.selection.context.kind)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['policy'],
        message: 'Texto fora da finalidade ou aplicação.',
      })
    const expectedCanAllow = Boolean(
      value.policy &&
        value.custody === 'family_account' &&
        value.ownDecision?.decision !== 'deny' &&
        !value.reauthenticationRequired,
    )
    if (value.canAllow !== expectedCanAllow)
      ctx.addIssue({
        code: 'custom',
        path: ['canAllow'],
        message: 'Possibilidade de aceite inconsistente.',
      })
    if (value.effective.reason !== consentReasonByState[value.effective.state])
      ctx.addIssue({
        code: 'custom',
        path: ['effective'],
        message: 'Estado e motivo incompatíveis.',
      })
    if (
      value.blockedByGeneralDecision &&
      (value.selection.context.kind === 'platform' || value.effective.state !== 'denied')
    )
      ctx.addIssue({
        code: 'custom',
        path: ['blockedByGeneralDecision'],
        message: 'Negativa geral incompatível com a aplicação.',
      })
  })
  .readonly()
export type ParentConsentReview = z.infer<typeof ParentConsentReviewSchema>

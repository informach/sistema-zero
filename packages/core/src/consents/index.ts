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
] as const
export const ConsentPurposeSchema = z.enum(CONSENT_PURPOSES)
export type ConsentPurpose = z.infer<typeof ConsentPurposeSchema>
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
export const ConsentPolicySchema = z
  .strictObject({
    id: IdentityUuidSchema,
    purpose: ConsentPurposeSchema,
    contextKind: z.enum(['platform', 'workshop_session', 'institution']),
    policyVersion: PolicyVersionSchema,
    textVersion: PolicyVersionSchema,
    textSha256: Sha256Schema,
    state: z.enum(['draft', 'published', 'withdrawn']),
  })
  .readonly()
export type ConsentPolicy = z.infer<typeof ConsentPolicySchema>
export const ConsentDecisionSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    userId: IdentityUuidSchema,
    purpose: ConsentPurposeSchema,
    context: ConsentContextSchema,
    decision: z.enum(['allow', 'deny', 'withdraw']),
    sequence: VersionSchema,
    guardianAuthorizationVersion: VersionSchema,
    authorityDecisionRef: IdentityUuidSchema,
    policyId: IdentityUuidSchema,
    policyVersion: PolicyVersionSchema,
    textVersion: PolicyVersionSchema,
    textSha256: Sha256Schema,
    replacesDecisionId: IdentityUuidSchema.nullable(),
    createdAt: InstantSchema,
    expiresAt: InstantSchema.nullable(),
  })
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
export const ConsentSelectionSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    purpose: ConsentPurposeSchema,
    context: ConsentContextSchema,
  })
  .readonly()
export type ConsentSelection = z.infer<typeof ConsentSelectionSchema>
export const CurrentConsentStateSchema = z
  .strictObject({
    selection: ConsentSelectionSchema,
    state: z.enum(['allowed', 'denied', 'pending', 'temporarily_unavailable']),
    reason: z.enum([
      'current_consent',
      'negative_decision',
      'missing_consent',
      'policy_unavailable',
    ]),
    decisionRefs: z.array(IdentityUuidSchema).max(1_000).readonly(),
    validUntil: InstantSchema,
  })
  .superRefine((value, ctx) => {
    const reasons = {
      allowed: 'current_consent',
      denied: 'negative_decision',
      pending: 'missing_consent',
      temporarily_unavailable: 'policy_unavailable',
    }
    if (
      value.reason !== reasons[value.state] ||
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
  now: Date
}): ConsentResolution {
  const selection = ConsentSelectionSchema.parse(input.selection)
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
    if (Date.parse(record.createdAt) > now) throw new Error('Decisão de consentimento no futuro.')
    const owner = `${record.userId}:${recordKey}`,
      previous = latest.get(owner)
    if (previous?.sequence === record.sequence && previous.id !== record.id)
      throw new Error('Sequência de consentimento conflitante.')
    if (!previous || record.sequence > previous.sequence) latest.set(owner, record)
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
    policy.contextKind !== selection.context.kind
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
    return (
      record.decision === 'allow' &&
      consentContextKey(record.context) === key &&
      (record.expiresAt === null || Date.parse(record.expiresAt) > now) &&
      guardian?.authorizationVersion === record.guardianAuthorizationVersion &&
      guardian.authorityDecisionRef === record.authorityDecisionRef &&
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

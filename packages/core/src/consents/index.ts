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
export const ConsentPolicySchema = z
  .strictObject({
    id: IdentityUuidSchema,
    purpose: ConsentPurposeSchema,
    contextKind: ConsentContextKindSchema,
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

const ConsentTextBodySchema = z
  .string()
  .transform((value) => value.replace(/\r\n?/g, '\n').trim())
  .pipe(z.string().min(1).max(20_000))
/**
 * "O que mudou nesta versão" (redesenho do Família pelo perfil Realizador, 12/12/2026): um resumo
 * curto, opcional, que a equipe escreve ao publicar uma versão nova. É só ajuda de leitura: a
 * decisão continua presa ao texto (`textSha256` cobre o texto, não o resumo). Vazio vira `null`.
 */
export const CONSENT_CHANGE_SUMMARY_MAX = 600
export const ConsentChangeSummarySchema = z
  .string()
  .max(CONSENT_CHANGE_SUMMARY_MAX * 2)
  .transform((value) => value.replace(/\r\n?/g, '\n').trim())
  .pipe(z.string().max(CONSENT_CHANGE_SUMMARY_MAX))
  .transform((value) => value || null)
  .nullable()
export const CreateConsentPolicyCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    purpose: ConsentPurposeSchema,
    contextKind: ConsentContextKindSchema,
    policyVersion: PolicyVersionSchema,
    textVersion: PolicyVersionSchema,
    textBody: ConsentTextBodySchema,
    changeSummary: ConsentChangeSummarySchema.optional().transform((value) => value ?? null),
  })
  .readonly()
/** O que se envia (o resumo é opcional); quem grava interpreta com o schema. */
export type CreateConsentPolicyCommand = z.input<typeof CreateConsentPolicyCommandSchema>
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
    changeSummary: z.string().max(CONSENT_CHANGE_SUMMARY_MAX).nullable().default(null),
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
        changeSummary: z.string().max(CONSENT_CHANGE_SUMMARY_MAX).nullable().optional(),
      })
      .readonly()
      .nullable(),
    /**
     * A autorização mudou depois que esta pessoa permitiu (Realizador, 12/12/2026): a última
     * decisão própria foi `allow` numa versão anterior. Só para a leitura; o estado efetivo e o
     * motivo continuam os de sempre (`pending`, `missing_consent`).
     */
    versionChange: z
      .strictObject({
        previousPolicyVersion: PolicyVersionSchema,
        previousTextVersion: PolicyVersionSchema,
        changeSummary: z.string().max(CONSENT_CHANGE_SUMMARY_MAX).nullable(),
        /**
         * "Antes e agora" (Mesa da família, lote 3, 16/12/2026), opcionais: o Auth antigo não
         * manda. O texto integral da versão que esta pessoa permitiu (a versão antiga continua
         * guardada; `null` quando ela não confere com o hash da decisão) e quando cada versão
         * foi publicada.
         */
        previousTextBody: ConsentTextBodySchema.nullable().optional(),
        previousPublishedAt: InstantSchema.nullable().optional(),
        publishedAt: InstantSchema.nullable().optional(),
      })
      .readonly()
      .nullable()
      .optional(),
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

/**
 * As autorizações de uma criança que mudaram depois que esta pessoa permitiu (o "Precisa de você"
 * do Família): a finalidade, a aplicação e as duas versões. Lista só do contexto da plataforma.
 */
export const ParentConsentChangesSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    changes: z
      .array(
        z
          .strictObject({
            purpose: ConsentPurposeSchema,
            previousPolicyVersion: PolicyVersionSchema,
            policyVersion: PolicyVersionSchema,
            changeSummary: z.string().max(CONSENT_CHANGE_SUMMARY_MAX).nullable(),
          })
          .readonly(),
      )
      .max(50)
      .readonly(),
  })
  .readonly()
export type ParentConsentChanges = z.infer<typeof ParentConsentChangesSchema>

/**
 * O nome de cada finalidade como a família lê (Mesa da família, lote 3, 16/12/2026): o mesmo do
 * cartão de autorizações do Família, agora numa fonte só para o Auth devolver na leitura agregada.
 */
export const CONSENT_PURPOSE_LABELS: Readonly<Record<ConsentPurpose, string>> = {
  learning_followup: 'Acompanhamento da aprendizagem',
  community_participation: 'Participação na comunidade',
  social_publication: 'Publicação de criações',
  voice_messages: 'Voz para recados',
  conversational_ai: 'Conversa com o Zappy',
  live_microphone: 'Microfone na oficina',
  live_camera: 'Câmera na oficina',
  live_transmission: 'Transmissão ao vivo',
  live_recording: 'Gravação da oficina',
  support_access: 'Ajuda do suporte na área da criança',
}

/**
 * Como a tabela da família lê cada linha: o estado efetivo, com a retirada separada da pendência
 * (efetivo `pending` cuja última decisão própria ou alheia naquele contexto é `withdraw`).
 */
export const PARENT_CONSENT_OVERVIEW_STATES = [
  'allowed',
  'denied',
  'pending',
  'withdrawn',
  'temporarily_unavailable',
] as const
export const PARENT_CONSENT_OVERVIEW_MAX_ITEMS = 1_000
/** Quem tomou a última decisão da linha, sem identidade nem prova de outro responsável. */
export const PARENT_CONSENT_DECIDED_BY = ['you', 'other_guardian', 'support'] as const
export const ParentConsentOverviewItemSchema = z
  .strictObject({
    purpose: ConsentPurposeSchema,
    purposeLabel: z.string().min(1).max(120),
    context: ConsentContextSchema,
    /** O nome da escola quando o Auth o conhece; oficina e plataforma sempre `null`. */
    contextName: z.string().min(1).max(160).nullable(),
    state: z.enum(PARENT_CONSENT_OVERVIEW_STATES),
    effective: z
      .strictObject({ state: ConsentStateSchema, reason: ConsentReasonSchema })
      .readonly(),
    /** A versão publicada agora para a finalidade e o tipo de aplicação; `null` sem texto. */
    policy: z
      .strictObject({
        id: IdentityUuidSchema,
        policyVersion: PolicyVersionSchema,
        textVersion: PolicyVersionSchema,
        publishedAt: InstantSchema,
      })
      .readonly()
      .nullable(),
    /** A decisão que explica a linha: a que vale agora ou, sem ela, a mais recente no contexto. */
    lastDecision: z
      .strictObject({
        decision: z.enum(['allow', 'deny', 'withdraw']),
        decidedAt: InstantSchema,
        decidedBy: z.enum(PARENT_CONSENT_DECIDED_BY),
        policyVersion: PolicyVersionSchema,
        textVersion: PolicyVersionSchema,
      })
      .readonly()
      .nullable(),
    /** A última decisão desta pessoa no contexto (sequência e referência para mudar de ideia). */
    ownDecision: z
      .strictObject({
        id: IdentityUuidSchema,
        decision: z.enum(['allow', 'deny', 'withdraw']),
        sequence: VersionSchema,
        policyId: IdentityUuidSchema,
        policyVersion: PolicyVersionSchema,
        textVersion: PolicyVersionSchema,
        createdAt: InstantSchema,
      })
      .readonly()
      .nullable(),
    /** A permissão desta pessoa foi dada numa versão que não é a publicada agora. */
    versionChanged: z.boolean(),
    /** Uma negativa da plataforma decide esta aplicação específica. */
    blockedByGeneralDecision: z.boolean(),
  })
  .superRefine((value, ctx) => {
    const { state } = value.effective
    const expected =
      state === 'pending' && value.lastDecision?.decision === 'withdraw' ? 'withdrawn' : state
    if (value.effective.reason !== consentReasonByState[state] || value.state !== expected)
      ctx.addIssue({ code: 'custom', path: ['state'], message: 'Estado da linha incoerente.' })
    if (
      value.blockedByGeneralDecision &&
      (value.context.kind === 'platform' || value.effective.state !== 'denied')
    )
      ctx.addIssue({
        code: 'custom',
        path: ['blockedByGeneralDecision'],
        message: 'Negativa geral incompatível com a aplicação.',
      })
    if (value.context.kind !== 'institution' && value.contextName !== null)
      ctx.addIssue({ code: 'custom', path: ['contextName'], message: 'Nome fora da escola.' })
    if (
      value.versionChanged &&
      !(
        value.policy &&
        value.ownDecision?.decision === 'allow' &&
        value.ownDecision.policyId !== value.policy.id
      )
    )
      ctx.addIssue({
        code: 'custom',
        path: ['versionChanged'],
        message: 'Mudança de versão incoerente.',
      })
  })
  .readonly()
export type ParentConsentOverviewItem = z.infer<typeof ParentConsentOverviewItemSchema>

/**
 * Tudo o que a criança pode fazer (aba Autorizações do Família, Mesa da família, lote 3,
 * 16/12/2026): uma linha por finalidade e aplicação conhecidas (plataforma, sessões de oficina e
 * escolas), sem identidade de outro responsável. Linhas únicas por finalidade + aplicação.
 */
export const ParentConsentOverviewSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    items: z
      .array(ParentConsentOverviewItemSchema)
      .max(PARENT_CONSENT_OVERVIEW_MAX_ITEMS)
      .readonly(),
  })
  .superRefine((value, ctx) => {
    const keys = value.items.map((item) => `${item.purpose}|${consentContextKey(item.context)}`)
    if (new Set(keys).size !== keys.length)
      ctx.addIssue({ code: 'custom', path: ['items'], message: 'Linha repetida.' })
  })
  .readonly()
export type ParentConsentOverview = z.infer<typeof ParentConsentOverviewSchema>

/**
 * As últimas entradas da equipe na área da criança (Mesa da família, lote 6, 16/12/2026): a Ajuda
 * do Família mostra a última visita ao lado da autorização `support_access`. Cada entrada leva
 * quando a equipe entrou, até quando a sessão valia (no máximo 30 minutos) e o primeiro nome de
 * quem entrou, quando o Auth o tem. Nunca o e-mail nem o id da equipe. Mais recente primeiro.
 */
export const PARENT_SUPPORT_VIEWS_MAX = 5
export const ParentSupportViewSchema = z
  .strictObject({
    at: InstantSchema,
    until: InstantSchema,
    staffName: z.string().min(1).max(100).nullable(),
  })
  .refine((value) => Date.parse(value.until) >= Date.parse(value.at), {
    message: 'A entrada termina antes de começar.',
    path: ['until'],
  })
  .readonly()
export type ParentSupportView = z.infer<typeof ParentSupportViewSchema>
export const ParentSupportViewsSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    views: z.array(ParentSupportViewSchema).max(PARENT_SUPPORT_VIEWS_MAX).readonly(),
  })
  .readonly()
export type ParentSupportViews = z.infer<typeof ParentSupportViewsSchema>

import { z } from 'zod'
import { InstantSchema, PolicyVersionSchema, VersionSchema } from '../contracts'
import { FAMILY_ADULT_CAPACITY } from '../family-membership'
import { IdentityUuidSchema } from '../identity'

export const LearnerCustodySchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('family_account'), familyId: IdentityUuidSchema }),
  z.strictObject({
    kind: z.literal('institutional_provisional'),
    institutionId: IdentityUuidSchema,
    registrationId: IdentityUuidSchema,
  }),
  z.strictObject({ kind: z.literal('recovery_pending'), recoveryCaseId: IdentityUuidSchema }),
])
export type LearnerCustody = Readonly<z.infer<typeof LearnerCustodySchema>>

export const LearnerIdentitySchema = z.strictObject({
  profileId: IdentityUuidSchema,
  admission: z.enum(['pending', 'ready']),
  custody: LearnerCustodySchema,
})
export type LearnerIdentity = Readonly<z.infer<typeof LearnerIdentitySchema>>

/** Identidade resolvida pelo Auth, nunca uma prova de autoridade enviada pelo navegador. */
export const VerifiedActorSchema = z
  .strictObject({
    actorId: IdentityUuidSchema,
    sessionId: IdentityUuidSchema,
    familyId: IdentityUuidSchema.nullable(),
    kind: z.enum(['adult', 'learner', 'service']),
    effectiveProfileId: IdentityUuidSchema.nullable(),
    supportCaseId: IdentityUuidSchema.nullable(),
    authorizationVersion: VersionSchema,
  })
  .superRefine((actor, ctx) => {
    if (actor.kind === 'learner' && actor.effectiveProfileId === null)
      ctx.addIssue({ code: 'custom', path: ['effectiveProfileId'], message: 'Perfil obrigatório.' })
    // Suporte na área da criança (08/12/2026): o aprendiz visto pela sessão de suporte leva o
    // `supportCaseId` igual à própria sessão (a família `kids.support`). Serviço nunca é suporte.
    if (
      actor.supportCaseId !== null &&
      (actor.kind === 'service' ||
        (actor.kind === 'learner' && actor.supportCaseId !== actor.sessionId))
    )
      ctx.addIssue({
        code: 'custom',
        path: ['supportCaseId'],
        message: 'Ator de suporte inválido.',
      })
  })
export type VerifiedActor = Readonly<z.infer<typeof VerifiedActorSchema>>

/** Comprar ou administrar uma família não comprova responsabilidade por uma criança. */
export const FAMILY_MEMBER_PERMISSIONS = ['manage_family', 'manage_billing'] as const
export const PROFILE_GUARDIAN_PERMISSIONS = [
  'read_progress',
  'communicate',
  'organize_activities',
  'manage_consents',
] as const
export const FamilyMemberPermissionSchema = z.enum(FAMILY_MEMBER_PERMISSIONS)
export const ProfileGuardianPermissionSchema = z.enum(PROFILE_GUARDIAN_PERMISSIONS)
export type FamilyMemberPermission = z.infer<typeof FamilyMemberPermissionSchema>
export type ProfileGuardianPermission = z.infer<typeof ProfileGuardianPermissionSchema>

export const FamilyAccountSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    state: z.enum(['active', 'recovery_pending', 'closed']),
    principalUserId: IdentityUuidSchema.nullable(),
    version: VersionSchema,
    createdAt: InstantSchema,
    updatedAt: InstantSchema,
  })
  .superRefine((family, ctx) => {
    if (family.state === 'active' && family.principalUserId === null)
      ctx.addIssue({ code: 'custom', path: ['principalUserId'], message: 'Principal obrigatório.' })
    if (Date.parse(family.updatedAt) < Date.parse(family.createdAt))
      ctx.addIssue({ code: 'custom', path: ['updatedAt'], message: 'Data anterior à criação.' })
  })
export type FamilyAccount = Readonly<z.infer<typeof FamilyAccountSchema>>

export const FamilyPageRequestSchema = z.strictObject({
  limit: z.number().int().min(1).max(100),
  after: IdentityUuidSchema.nullable(),
})
export type FamilyPageRequest = Readonly<z.infer<typeof FamilyPageRequestSchema>>
export type FamilyPage = Readonly<{
  families: readonly FamilyAccount[]
  nextCursor: string | null
}>

export const FamilyMemberSchema = z
  .strictObject({
    familyId: IdentityUuidSchema,
    userId: IdentityUuidSchema,
    permissions: z.array(FamilyMemberPermissionSchema).min(1).max(FAMILY_MEMBER_PERMISSIONS.length),
    startsAt: InstantSchema,
    endsAt: InstantSchema.nullable(),
    version: VersionSchema,
  })
  .superRefine((member, ctx) => {
    if (new Set(member.permissions).size !== member.permissions.length)
      ctx.addIssue({ code: 'custom', path: ['permissions'], message: 'Permissão repetida.' })
    if (member.endsAt !== null && Date.parse(member.endsAt) < Date.parse(member.startsAt))
      ctx.addIssue({ code: 'custom', path: ['endsAt'], message: 'Vigência inválida.' })
  })
export type FamilyMember = Readonly<z.infer<typeof FamilyMemberSchema>>

export const ProfileGuardianSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    userId: IdentityUuidSchema,
    role: z.enum(['principal', 'companion']),
    state: z.enum(['pending', 'active', 'revoked']),
    permissions: z
      .array(ProfileGuardianPermissionSchema)
      .min(1)
      .max(PROFILE_GUARDIAN_PERMISSIONS.length),
    authorityDecisionRef: IdentityUuidSchema,
    activationBasis: z.enum([
      'preserved_legacy_owner',
      'accepted_invitation',
      'verified_transfer',
      'accepted_creation_declaration',
    ]),
    acceptedAt: InstantSchema.nullable(),
    startsAt: InstantSchema,
    endsAt: InstantSchema.nullable(),
    authorizationVersion: VersionSchema,
  })
  .superRefine((guardian, ctx) => {
    if (new Set(guardian.permissions).size !== guardian.permissions.length)
      ctx.addIssue({ code: 'custom', path: ['permissions'], message: 'Permissão repetida.' })
    if (
      guardian.state === 'active' &&
      ['accepted_invitation', 'accepted_creation_declaration'].includes(guardian.activationBasis) &&
      guardian.acceptedAt === null
    )
      ctx.addIssue({ code: 'custom', path: ['acceptedAt'], message: 'Aceite obrigatório.' })
    if (guardian.state === 'revoked' && guardian.endsAt === null)
      ctx.addIssue({ code: 'custom', path: ['endsAt'], message: 'Retirada sem data.' })
    if (
      guardian.state !== 'revoked' &&
      guardian.endsAt !== null &&
      Date.parse(guardian.endsAt) < Date.parse(guardian.startsAt)
    )
      ctx.addIssue({ code: 'custom', path: ['endsAt'], message: 'Vigência inválida.' })
  })
export type ProfileGuardian = Readonly<z.infer<typeof ProfileGuardianSchema>>

/** Resumo PRIVADO do responsável: não usar em comunidade, ranking ou diretório social. */
export const GuardedProfileSummarySchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    label: z.string().trim().min(1).max(200),
    avatarUrl: z.string().max(4_000).nullable(),
    admission: z.enum(['pending', 'ready']),
    custodyKind: z.enum(['family_account', 'recovery_pending']),
    guardian: z
      .strictObject({
        role: z.enum(['principal', 'companion']),
        permissions: z
          .array(ProfileGuardianPermissionSchema)
          .min(1)
          .max(PROFILE_GUARDIAN_PERMISSIONS.length)
          .refine((permissions) => new Set(permissions).size === permissions.length)
          .readonly(),
        authorizationVersion: VersionSchema,
      })
      .readonly(),
  })
  .readonly()
export type GuardedProfileSummary = z.infer<typeof GuardedProfileSummarySchema>
export const GuardedProfilePageSchema = z
  .strictObject({
    profiles: z.array(GuardedProfileSummarySchema).max(100).readonly(),
    nextCursor: IdentityUuidSchema.nullable(),
  })
  .readonly()
export type GuardedProfilePage = z.infer<typeof GuardedProfilePageSchema>

/** O consumidor recebe a decisão e a referência, sem documento ou prova bruta. */
export const AgeAssuranceDecisionSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    subject: z.discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('account'), accountId: IdentityUuidSchema }),
      z.strictObject({ kind: z.literal('profile'), profileId: IdentityUuidSchema }),
    ]),
    purpose: z.string().trim().min(1).max(100),
    methodRef: IdentityUuidSchema,
    evidenceRef: IdentityUuidSchema,
    policyVersion: PolicyVersionSchema,
    state: z.enum(['confirmed', 'inconclusive', 'expired', 'revoked']),
    ageBand: z.enum(['under_13', '13_to_15', '16_to_17', 'adult']).nullable(),
    confidence: z.enum(['insufficient', 'sufficient']),
    assessedAt: InstantSchema,
    expiresAt: InstantSchema,
    guardianAuthorityDecisionRef: IdentityUuidSchema.nullable(),
  })
  .superRefine((decision, ctx) => {
    if (Date.parse(decision.expiresAt) <= Date.parse(decision.assessedAt))
      ctx.addIssue({ code: 'custom', path: ['expiresAt'], message: 'Vigência inválida.' })
    if (
      decision.state === 'confirmed' &&
      (decision.confidence !== 'sufficient' || decision.ageBand === null)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['state'],
        message: 'Confirmação sem prova suficiente.',
      })
  })
export type AgeAssuranceDecision = Readonly<z.infer<typeof AgeAssuranceDecisionSchema>>

/** Consulta interna de autoridade parental: não concede direitos comerciais nem delegação de estudo. */
export const ParentProfileActorSchema = z
  .strictObject({
    userId: IdentityUuidSchema,
    sessionId: IdentityUuidSchema,
  })
  .readonly()
export type ParentProfileActor = z.infer<typeof ParentProfileActorSchema>
export const GuardianAuthorizationRequestSchema = z
  .strictObject({
    actor: ParentProfileActorSchema,
    profileId: IdentityUuidSchema,
    permission: ProfileGuardianPermissionSchema,
    activityFamily: z.literal(true).optional(),
  })
  .readonly()
export type GuardianAuthorizationRequest = z.infer<typeof GuardianAuthorizationRequestSchema>
export const GuardianAuthorizationDecisionSchema = z
  .strictObject({
    actor: ParentProfileActorSchema,
    profileId: IdentityUuidSchema,
    permission: ProfileGuardianPermissionSchema,
    activityFamilyAccountId: IdentityUuidSchema.optional(),
    allowed: z.boolean(),
    authorizationVersion: VersionSchema.nullable(),
    validUntil: InstantSchema,
  })
  .superRefine((value, ctx) => {
    if (value.allowed !== (value.authorizationVersion !== null))
      ctx.addIssue({
        code: 'custom',
        path: ['authorizationVersion'],
        message: 'Versão incompatível com a decisão.',
      })
  })
  .readonly()
export type GuardianAuthorizationDecision = z.infer<typeof GuardianAuthorizationDecisionSchema>

/**
 * D2 — autoridade familiar atual (gestão ou cobrança) de um adulto com a sessão parental própria.
 * É distinta de guarda e de consentimento; não concede acesso a perfis nem licença. O consumidor
 * usa a decisão só dentro de `validUntil` (no máximo 2s) e só para a família consultada.
 */
export const FamilyAuthorityRequestSchema = z
  .strictObject({
    actor: ParentProfileActorSchema,
    familyId: IdentityUuidSchema,
    permission: FamilyMemberPermissionSchema,
  })
  .readonly()
export type FamilyAuthorityRequest = z.infer<typeof FamilyAuthorityRequestSchema>
export const FamilyAuthorityDecisionSchema = z
  .strictObject({
    actor: ParentProfileActorSchema,
    familyId: IdentityUuidSchema,
    permission: FamilyMemberPermissionSchema,
    allowed: z.boolean(),
    familyVersion: VersionSchema.nullable(),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((value, ctx) => {
    if (value.allowed !== (value.familyVersion !== null))
      ctx.addIssue({
        code: 'custom',
        path: ['familyVersion'],
        message: 'Versão incompatível com a decisão.',
      })
    const start = Date.parse(value.checkedAt),
      end = Date.parse(value.validUntil)
    if (!(end > start && end <= start + 2_000))
      ctx.addIssue({ code: 'custom', path: ['validUntil'], message: 'Janela inválida.' })
  })
  .readonly()
export type FamilyAuthorityDecision = z.infer<typeof FamilyAuthorityDecisionSchema>

/**
 * Autoridade familiar para o comércio (P1-05), S2S por conta: o Funnel recebe a conta de quem
 * compra do BFF assinado e pergunta ao Auth a família com cobrança, a gestão para escolher perfis e
 * os perfis admitidos. Não concede guarda, licença nem acesso a perfis.
 */
export const FAMILY_COMMERCE_AUTHORITY_WINDOW_MS = 2_000
const commerceIds = z
  .array(IdentityUuidSchema)
  .max(100)
  .refine((ids) => new Set(ids).size === ids.length, 'Identidade repetida.')
  .readonly()
const commerceWindow = { checkedAt: InstantSchema, validUntil: InstantSchema }
const validCommerceWindow = (value: { checkedAt: string; validUntil: string }) => {
  const elapsed = Date.parse(value.validUntil) - Date.parse(value.checkedAt)
  return elapsed > 0 && elapsed <= FAMILY_COMMERCE_AUTHORITY_WINDOW_MS
}

export const FamilyCommerceAuthorityRequestSchema = z
  .discriminatedUnion('op', [
    z.strictObject({ op: z.literal('buyer_family'), accountId: IdentityUuidSchema }),
    z.strictObject({
      op: z.literal('select_profiles'),
      accountId: IdentityUuidSchema,
      familyId: IdentityUuidSchema,
    }),
    z.strictObject({ op: z.literal('admitted_profiles'), familyId: IdentityUuidSchema }),
    // Adultos da casa têm direito próprio ao Mural, inclusive quem não administra a cobrança.
    z.strictObject({ op: z.literal('adult_community_scope'), accountId: IdentityUuidSchema }),
    z.strictObject({
      op: z.literal('checkout_scope'),
      accountId: IdentityUuidSchema,
      familyId: IdentityUuidSchema.optional(),
    }),
    z.strictObject({
      op: z.literal('selection_scope'),
      accountId: IdentityUuidSchema,
      familyId: IdentityUuidSchema,
      profileIds: commerceIds,
    }),
    /** Crédito do curso avulso (proposta Família): quem cobra a família e quais adultos ela tem. */
    z.strictObject({
      op: z.literal('course_credit_scope'),
      accountId: IdentityUuidSchema,
      familyId: IdentityUuidSchema,
    }),
    /**
     * Mesa da família, lote 6: a cobrança vista pela família. Qualquer adulto ATUAL (`manage_family`)
     * vê a assinatura do pacote e o histórico da família e pode pausar ou cancelar a renovação; o
     * resto da cobrança continua com quem tem `manage_billing`. Sem `familyId`, a família principal
     * da conta ou a única em que ela está.
     */
    z.strictObject({
      op: z.literal('billing_view_scope'),
      accountId: IdentityUuidSchema,
      familyId: IdentityUuidSchema.optional(),
      /**
       * A sessão regular do pedido (`x-auth-regular-session-id`). Com ela, o Auth confere no banco
       * que a sessão está viva e é desta conta e devolve a hora da última autenticação real
       * (`session`): pausar e cancelar pedem login recente por essa hora, não só pela do token.
       */
      regularSessionId: IdentityUuidSchema.optional(),
    }),
  ])
  .readonly()
export type FamilyCommerceAuthorityRequest = z.infer<typeof FamilyCommerceAuthorityRequestSchema>
export const FamilyCommerceAuthorityResultSchema = z.discriminatedUnion('op', [
  z
    .strictObject({
      op: z.literal('adult_community_scope'),
      accountId: IdentityUuidSchema,
      familyIds: commerceIds,
      ...commerceWindow,
    })
    .refine(validCommerceWindow, 'Janela da autoridade familiar inválida.'),
  z.strictObject({
    op: z.literal('buyer_family'),
    family: z
      .strictObject({ familyId: IdentityUuidSchema, familyVersion: VersionSchema })
      .readonly()
      .nullable(),
  }),
  z.strictObject({ op: z.literal('select_profiles'), allowed: z.boolean() }),
  z.strictObject({
    op: z.literal('admitted_profiles'),
    profileIds: z.array(IdentityUuidSchema).max(100).readonly(),
  }),
  z
    .strictObject({
      op: z.literal('checkout_scope'),
      accountId: IdentityUuidSchema,
      ...commerceWindow,
      family: z
        .strictObject({
          familyId: IdentityUuidSchema,
          familyVersion: VersionSchema,
          /** Donos V1 ligados por fato histórico à família; membros atuais não são inferidos. */
          legacyAccountIds: commerceIds,
          profileIds: commerceIds,
        })
        .readonly()
        .nullable(),
    })
    .refine(validCommerceWindow, 'Janela da autoridade comercial inválida.'),
  z
    .strictObject({
      op: z.literal('selection_scope'),
      accountId: IdentityUuidSchema,
      familyId: IdentityUuidSchema,
      profileIds: commerceIds,
      allowed: z.boolean(),
      ...commerceWindow,
    })
    .refine(validCommerceWindow, 'Janela da autoridade comercial inválida.'),
  z
    .strictObject({
      op: z.literal('course_credit_scope'),
      accountId: IdentityUuidSchema,
      familyId: IdentityUuidSchema,
      ...commerceWindow,
      /**
       * `null` quando a conta não administra a cobrança desta família ativa. Os adultos são os
       * membros ATUAIS com conta ativa (o comprador entre eles), nunca donos históricos.
       */
      family: z
        .strictObject({
          familyVersion: VersionSchema,
          principalAccountId: IdentityUuidSchema,
          adultAccountIds: z
            .array(IdentityUuidSchema)
            .min(1)
            .max(FAMILY_ADULT_CAPACITY)
            .refine((ids) => new Set(ids).size === ids.length, 'Identidade repetida.')
            .readonly(),
        })
        .readonly()
        .nullable(),
    })
    .refine(validCommerceWindow, 'Janela da autoridade comercial inválida.'),
  z
    .strictObject({
      op: z.literal('billing_view_scope'),
      accountId: IdentityUuidSchema,
      ...commerceWindow,
      /**
       * `null` é a recusa: a conta não é adulta ATUAL de uma família ativa (ex-membro, conta
       * inativa, família encerrada ou ambígua). Os adultos são os membros atuais com conta ativa,
       * o chamador entre eles; os primeiros nomes servem para "quem pagou" e "quem pausou".
       */
      family: z
        .strictObject({
          familyId: IdentityUuidSchema,
          familyVersion: VersionSchema,
          principalAccountId: IdentityUuidSchema,
          adultAccountIds: z
            .array(IdentityUuidSchema)
            .min(1)
            .max(FAMILY_ADULT_CAPACITY)
            .refine((ids) => new Set(ids).size === ids.length, 'Identidade repetida.')
            .readonly(),
          adultFirstNames: z.record(IdentityUuidSchema, z.string().min(1).max(80).nullable()),
          /** O chamador tem `manage_billing` nesta família (trocar o cartão, cobrança nova). */
          callerCanManageBilling: z.boolean(),
        })
        .refine(
          (family) =>
            Object.keys(family.adultFirstNames).length === family.adultAccountIds.length &&
            family.adultAccountIds.every((id) => Object.hasOwn(family.adultFirstNames, id)),
          'Nomes fora da lista de adultos.',
        )
        .readonly()
        .nullable(),
      /**
       * Só quando o pedido trouxe `regularSessionId`: `null` = a sessão não está viva ou é de outra
       * conta; `authenticatedAt` em segundos (`0` = hora desconhecida, nunca conta como recente).
       */
      session: z
        .strictObject({ authenticatedAt: z.number().int().min(0) })
        .readonly()
        .nullable()
        .optional(),
    })
    .refine(
      (value) => !value.family || value.family.adultAccountIds.includes(value.accountId),
      'O chamador precisa ser um dos adultos.',
    )
    .refine(validCommerceWindow, 'Janela da autoridade comercial inválida.'),
])
export type FamilyCommerceAuthorityResult = z.infer<typeof FamilyCommerceAuthorityResultSchema>

/**
 * D3 — ponte explícita perfil → família durável → conta antiga, para migrar direitos legados em
 * fontes `legacy`. Fatos, não autorização: a conta antiga identifica de quem eram as matrículas
 * históricas; nunca recria adulto apagado nem promove guardião a dono financeiro.
 */
export const LegacyFamilyBridgeRequestSchema = z
  .strictObject({
    profileIds: z
      .array(IdentityUuidSchema)
      .min(1)
      .max(100)
      .refine((ids) => new Set(ids).size === ids.length, 'IDs repetidos.')
      .readonly(),
  })
  .readonly()
export type LegacyFamilyBridgeRequest = z.infer<typeof LegacyFamilyBridgeRequestSchema>
export const LegacyFamilyBridgeRecordSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    found: z.boolean(),
    status: z.enum(['active', 'archived']).nullable(),
    custody: z.enum(['family_account', 'institutional_provisional', 'recovery_pending']).nullable(),
    familyId: IdentityUuidSchema.nullable(),
    familyPrincipalUserId: IdentityUuidSchema.nullable(),
    legacyAccountUserId: IdentityUuidSchema.nullable(),
    backfill: z.enum(['pending', 'preserved', 'already_canonical', 'needs_review']).nullable(),
  })
  .readonly()
export type LegacyFamilyBridgeRecord = z.infer<typeof LegacyFamilyBridgeRecordSchema>
export const LegacyFamilyBridgeSchema = z
  .strictObject({ records: z.array(LegacyFamilyBridgeRecordSchema).min(1).max(100).readonly() })
  .readonly()
export type LegacyFamilyBridge = z.infer<typeof LegacyFamilyBridgeSchema>

/** Cadastro privado: consentimentos e direitos de acesso têm seus próprios comandos. */
export const ParentProfileDetailsChangesSchema = z
  .strictObject({
    name: z.string().trim().min(3).max(60).optional(),
    publicNickname: z.string().trim().min(2).max(40).optional(),
    birthDate: z.iso.date().optional(),
    avatarUrl: z.string().trim().max(4_000).nullable().optional(),
    whatsapp: z.string().trim().max(60).nullable().optional(),
  })
  .refine((changes) => Object.values(changes).some((value) => value !== undefined), {
    message: 'Informe o que deseja alterar.',
  })
export const EditParentProfileDetailsCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    expectedDetailsVersion: VersionSchema,
    expectedGuardianVersion: VersionSchema,
    changes: ParentProfileDetailsChangesSchema,
  })
  .readonly()
export type EditParentProfileDetailsCommand = z.infer<typeof EditParentProfileDetailsCommandSchema>
export const ParentProfileDetailsSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    detailsVersion: VersionSchema,
    guardianAuthorizationVersion: VersionSchema,
    // Leitura conserva nomes legados; a régua de uma nova edição está em changes.
    fullName: z.string().min(1),
    publicNickname: z.string().nullable(),
    birthDate: z.iso.date().nullable(),
    avatarUrl: z.string().nullable(),
    whatsapp: z.string().nullable(),
    identityConfirmed: z.boolean(),
  })
  .readonly()
export type ParentProfileDetails = z.infer<typeof ParentProfileDetailsSchema>
/** Positive server proof for the temporary pre-backfill editor; absence/error never proves legacy. */
export const LegacyParentProfileDetailsSchema = z
  .strictObject({ kind: z.literal('legacy_profile'), profileId: IdentityUuidSchema })
  .readonly()
export const ParentProfileDetailsReadSchema = z.union([
  ParentProfileDetailsSchema,
  LegacyParentProfileDetailsSchema,
])
export type ParentProfileDetailsRead = z.infer<typeof ParentProfileDetailsReadSchema>
export const ParentProfileDetailsReceiptSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    detailsVersion: VersionSchema,
  })
  .readonly()
export type ParentProfileDetailsReceipt = z.infer<typeof ParentProfileDetailsReceiptSchema>

/** Derivado exclusivamente da sessão infantil autenticada. */
export const LearnerProfileActorSchema = z
  .strictObject({
    userId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    sessionId: IdentityUuidSchema,
  })
  .readonly()
export type LearnerProfileActor = z.infer<typeof LearnerProfileActorSchema>
export const EditLearnerProfileDetailsCommandSchema = z
  .strictObject({
    requestId: IdentityUuidSchema,
    expectedDetailsVersion: VersionSchema,
    expectedAuthorizationVersion: VersionSchema,
    changes: z
      .strictObject({
        publicNickname: z.string().trim().min(2).max(40).optional(),
        whatsapp: z.string().trim().max(20).nullable().optional(),
      })
      .refine((changes) => Object.values(changes).some((value) => value !== undefined), {
        message: 'Informe o que deseja alterar.',
      }),
  })
  .readonly()
export type EditLearnerProfileDetailsCommand = z.infer<
  typeof EditLearnerProfileDetailsCommandSchema
>
export const LearnerProfileDetailsSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    detailsVersion: VersionSchema,
    authorizationVersion: VersionSchema,
    label: z.string().min(1),
    publicNickname: z.string().nullable(),
    whatsapp: z.string().nullable(),
    identityConfirmed: z.boolean(),
  })
  .readonly()
export type LearnerProfileDetails = z.infer<typeof LearnerProfileDetailsSchema>
export const LearnerProfileDetailsReceiptSchema = ParentProfileDetailsReceiptSchema
export type LearnerProfileDetailsReceipt = z.infer<typeof LearnerProfileDetailsReceiptSchema>

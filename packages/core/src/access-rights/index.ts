import { z } from 'zod'
import { InstantSchema, PolicyVersionSchema, VersionSchema } from '../contracts'
import {
  LearnerProfileActorSchema,
  ParentProfileActorSchema,
  type VerifiedActor,
  VerifiedActorSchema,
} from '../family-identity'
import { IdentityUuidSchema } from '../identity'

export const ACCESS_ACTIONS = [
  'start',
  'continue',
  'edit',
  'execute',
  'read',
  'export',
  'publish',
  'assist',
  'mediate',
  'manage',
] as const
export const AccessActionSchema = z.enum(ACCESS_ACTIONS)
export type AccessAction = z.infer<typeof AccessActionSchema>

/** Resposta atual do Auth para uma ação; nunca aceitar como prova vinda do navegador. */
export const AccessIdentityScopeSchema = z
  .strictObject({
    profileId: IdentityUuidSchema,
    admission: z.enum(['pending', 'ready']),
    actorAllowed: z.boolean(),
    authorizationVersion: VersionSchema,
    validUntil: InstantSchema,
  })
  .readonly()
export type AccessIdentityScope = z.infer<typeof AccessIdentityScopeSchema>
export const AccessIdentityRequestSchema = z.strictObject({
  actor: VerifiedActorSchema,
  profileId: IdentityUuidSchema,
  action: AccessActionSchema,
})
export type AccessIdentityRequest = z.infer<typeof AccessIdentityRequestSchema>

/** Identidade do trabalho próprio registrada pelo servidor; não é licença do editor inteiro. */
export const CreatedWorkRefSchema = z.strictObject({
  kind: z.literal('created_work'),
  workId: IdentityUuidSchema,
  tool: z.enum(['studio', 'pinta', 'molda', 'pensa']),
})

export const ResourceRefSchema = z.discriminatedUnion('kind', [
  CreatedWorkRefSchema,
  z.strictObject({ kind: z.literal('journey'), audience: z.enum(['kids', 'adult']) }),
  z.strictObject({ kind: z.literal('course'), courseId: IdentityUuidSchema }),
  z.strictObject({ kind: z.literal('journey_execution'), executionId: IdentityUuidSchema }),
  z.strictObject({
    kind: z.literal('free_tool'),
    tool: z.enum(['studio', 'pinta', 'molda', 'pensa']),
  }),
  z.strictObject({
    kind: z.literal('activity_library'),
    libraryId: IdentityUuidSchema,
    catalogAudience: z.enum(['family', 'institution']),
  }),
  z.strictObject({ kind: z.literal('legacy_collection'), editionId: IdentityUuidSchema }),
  z.strictObject({
    kind: z.literal('profile_native'),
    profileId: IdentityUuidSchema,
    feature: z.enum(['avatar', 'personal_room']),
  }),
  z.strictObject({ kind: z.literal('activity_attempt'), attemptId: IdentityUuidSchema }),
  z.strictObject({
    kind: z.literal('activity_demo'),
    demoId: IdentityUuidSchema,
    accountId: IdentityUuidSchema,
  }),
  z.strictObject({
    kind: z.literal('assignment_variation_response'),
    responseId: IdentityUuidSchema,
  }),
  z.strictObject({
    kind: z.literal('community'),
    spaceId: IdentityUuidSchema,
    institutionId: IdentityUuidSchema.nullable(),
  }),
  z.strictObject({
    kind: z.literal('assignment_report'),
    institutionId: IdentityUuidSchema,
    assignmentId: IdentityUuidSchema,
  }),
  z.strictObject({
    kind: z.literal('workshop_package'),
    institutionId: IdentityUuidSchema,
    packageContractId: IdentityUuidSchema,
  }),
  z.strictObject({ kind: z.literal('workshop_occurrence'), occurrenceId: IdentityUuidSchema }),
  z.strictObject({
    kind: z.literal('official_workshop_participation'),
    occurrenceId: IdentityUuidSchema,
    participantId: IdentityUuidSchema,
  }),
  z.strictObject({
    kind: z.literal('official_workshop_group'),
    groupBookingId: IdentityUuidSchema,
    offeringId: IdentityUuidSchema,
  }),
  z.strictObject({ kind: z.literal('arquipelago'), worldRef: z.literal('vagalume') }),
  /**
   * Catálogo digital da família (proposta Família, 03/12/2026): todos os cursos e todas as
   * bibliotecas familiares publicados durante a vigência, inclusive os que entrarem depois da compra.
   * Oficinas, avulsos de outra família e recursos institucionais ficam de fora.
   */
  z.strictObject({ kind: z.literal('digital_catalog'), audience: z.literal('family') }),
])
export type ResourceRef = Readonly<z.infer<typeof ResourceRefSchema>>

/**
 * Régua única de "esta concessão cobre este recurso": o mesmo recurso, ou o catálogo digital da
 * família cobrindo um curso ou uma biblioteca familiar. Não decide vigência, ação nem alocação.
 */
export function grantResourceCovers(granted: ResourceRef, requested: ResourceRef): boolean {
  if (granted.kind === 'digital_catalog')
    return (
      requested.kind === 'digital_catalog' ||
      requested.kind === 'course' ||
      (requested.kind === 'activity_library' && requested.catalogAudience === 'family')
    )
  return JSON.stringify(canonicalResource(granted)) === JSON.stringify(canonicalResource(requested))
}

const FAMILY_DIGITAL_CATALOG: ResourceRef = Object.freeze({
  kind: 'digital_catalog',
  audience: 'family',
})

/** Recursos cujas concessões podem cobrir o pedido (para filtrar a leitura antes da régua). */
export function resourcesCovering(requested: ResourceRef): readonly ResourceRef[] {
  return grantResourceCovers(FAMILY_DIGITAL_CATALOG, requested) &&
    requested.kind !== 'digital_catalog'
    ? [requested, FAMILY_DIGITAL_CATALOG]
    : [requested]
}

function canonicalResource(resource: ResourceRef): readonly [string, unknown][] {
  return Object.entries(resource).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
}

export const GrantBeneficiarySchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('profile'), profileId: IdentityUuidSchema }),
  z.strictObject({ kind: z.literal('family'), familyId: IdentityUuidSchema }),
  z.strictObject({ kind: z.literal('institution'), institutionId: IdentityUuidSchema }),
])
export type GrantBeneficiary = Readonly<z.infer<typeof GrantBeneficiarySchema>>

export const GrantSourceSchema = z.strictObject({
  kind: z.enum([
    'purchase',
    'institution_contract',
    'institution_link',
    'scholarship',
    'manual',
    'legacy',
    'work_continuity',
  ]),
  id: IdentityUuidSchema,
  version: VersionSchema,
})
export type GrantSource = Readonly<z.infer<typeof GrantSourceSchema>>

export const AccessGrantSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    beneficiary: GrantBeneficiarySchema.readonly(),
    source: GrantSourceSchema.readonly(),
    resource: ResourceRefSchema.readonly(),
    actions: z.array(AccessActionSchema).min(1).max(ACCESS_ACTIONS.length).readonly(),
    startsAt: InstantSchema,
    endsAt: InstantSchema.nullable(),
    policyVersion: PolicyVersionSchema,
    status: z.enum(['active', 'revoked']),
  })
  .superRefine((grant, ctx) => {
    if (new Set(grant.actions).size !== grant.actions.length)
      ctx.addIssue({ code: 'custom', path: ['actions'], message: 'Ação repetida.' })
    if (grant.endsAt !== null && Date.parse(grant.endsAt) <= Date.parse(grant.startsAt))
      ctx.addIssue({ code: 'custom', path: ['endsAt'], message: 'Vigência inválida.' })
    if (grant.resource.kind === 'profile_native')
      ctx.addIssue({
        code: 'custom',
        path: ['resource'],
        message: 'Avatar e quarto são nativos; não recebem concessão comercial.',
      })
  })
  .readonly()
export type AccessGrant = Readonly<z.infer<typeof AccessGrantSchema>>

export const AccessDecisionSchema = z.discriminatedUnion('status', [
  z
    .strictObject({
      status: z.literal('allowed'),
      authority: z.enum(['license', 'native_profile', 'institutional_delegation']),
      sourceGrantIds: z.array(IdentityUuidSchema).max(1_000),
      actions: z.array(AccessActionSchema).min(1).max(ACCESS_ACTIONS.length),
      validUntil: InstantSchema,
      authorizationVersion: VersionSchema,
    })
    .superRefine((decision, ctx) => {
      if (decision.authority !== 'native_profile' && decision.sourceGrantIds.length === 0)
        ctx.addIssue({ code: 'custom', path: ['sourceGrantIds'], message: 'Fonte obrigatória.' })
      if (decision.authority === 'native_profile' && decision.sourceGrantIds.length !== 0)
        ctx.addIssue({
          code: 'custom',
          path: ['sourceGrantIds'],
          message: 'Recurso nativo sem licença.',
        })
      if (new Set(decision.sourceGrantIds).size !== decision.sourceGrantIds.length)
        ctx.addIssue({ code: 'custom', path: ['sourceGrantIds'], message: 'Fonte repetida.' })
      if (new Set(decision.actions).size !== decision.actions.length)
        ctx.addIssue({ code: 'custom', path: ['actions'], message: 'Ação repetida.' })
    }),
  z.strictObject({
    status: z.literal('denied'),
    reason: z.enum([
      'not_covered',
      'expired',
      'revoked',
      'not_assigned',
      'policy_blocked',
      'admission_pending',
    ]),
  }),
  z.strictObject({
    status: z.literal('temporarily_unavailable'),
    reason: z.enum(['identity_unavailable', 'license_unavailable', 'runtime_unavailable']),
    retryAfterSeconds: z.number().int().positive().max(86_400),
  }),
])
export type AccessDecision = Readonly<z.infer<typeof AccessDecisionSchema>>

/**
 * Porta única de decisão (proposta técnica, contratos.ts). Cada operação pergunta de novo: a
 * resposta não é token reutilizável e o navegador nunca fornece a prova autorizadora.
 */
export interface AccessDecisionPort {
  decide(
    actor: VerifiedActor,
    profileId: string,
    resource: ResourceRef,
    action: AccessAction,
  ): Promise<AccessDecision>
}

/**
 * Pergunta S2S de um serviço dono de recurso (ex.: o jogo) pela sessão de estudo que recebeu da
 * borda. O Members refaz a prova da sessão no Auth; estes IDs não são autoridade por si.
 */
export const LearnerAccessDecisionRequestSchema = z
  .strictObject({
    actor: LearnerProfileActorSchema,
    resource: ResourceRefSchema,
    action: AccessActionSchema,
  })
  .superRefine((request, ctx) => {
    if (
      request.resource.kind === 'profile_native' &&
      request.resource.profileId !== request.actor.profileId
    )
      ctx.addIssue({
        code: 'custom',
        path: ['resource'],
        message: 'Recurso nativo de outro perfil.',
      })
  })
  .readonly()
export type LearnerAccessDecisionRequest = z.infer<typeof LearnerAccessDecisionRequestSchema>

/**
 * Cobertura de licença por perfil para a área do responsável. Não é decisão de uso: identidade,
 * admissão e controles continuam na decisão de cada operação da criança.
 */
export const GuardianCoverageRequestSchema = z
  .strictObject({
    actor: ParentProfileActorSchema,
    profileIds: z
      .array(IdentityUuidSchema)
      .min(1)
      .max(20)
      .refine((ids) => new Set(ids).size === ids.length, 'Perfil repetido.'),
    resource: ResourceRefSchema,
    action: AccessActionSchema,
  })
  .readonly()
export type GuardianCoverageRequest = z.infer<typeof GuardianCoverageRequestSchema>

export const ProfileCoverageSchema = z.discriminatedUnion('state', [
  z.strictObject({
    state: z.literal('covered'),
    profileId: IdentityUuidSchema,
    sourceGrantIds: z.array(IdentityUuidSchema).min(1).max(1_000),
    validUntil: InstantSchema.nullable(),
    /**
     * Alguma concessão que cobre é o catálogo digital da família (a assinatura). Só na leitura
     * em processo do members que pede o detalhe (bibliotecas do responsável, Mesa da família,
     * lote 4); a rota S2S `/guardian-coverage` nunca manda (os leitores antigos são estritos).
     */
    viaDigitalCatalog: z.boolean().optional(),
  }),
  z.strictObject({ state: z.literal('not_covered'), profileId: IdentityUuidSchema }),
  z.strictObject({ state: z.literal('not_authorized'), profileId: IdentityUuidSchema }),
  z.strictObject({ state: z.literal('unavailable'), profileId: IdentityUuidSchema }),
])
export type ProfileCoverage = z.infer<typeof ProfileCoverageSchema>
export const GuardianCoverageResponseSchema = z.strictObject({
  profiles: z.array(ProfileCoverageSchema).max(20),
})
export type GuardianCoverageResponse = z.infer<typeof GuardianCoverageResponseSchema>

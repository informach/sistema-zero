import { z } from 'zod'
import { type AccessAction, type ResourceRef, ResourceRefSchema } from '../access-rights'
import { ActivityLibrarySlugSchema } from '../activity-library/materials'
import { BenefitDeliveryError, benefitDelivery } from '../commerce/family-order'
import { CentsSchema, InstantSchema, VersionSchema } from '../contracts'
import { FamilyOfferBenefitsSchema } from '../family-commerce/benefits'
import { IdentityUuidSchema } from '../identity'

/**
 * Bolsas próprias do Sistema Zero (P1-09). O Members é o dono canônico de programa, orçamento e
 * concessão. A bolsa financia direitos definidos por uma fonte positiva `scholarship` (P1-03):
 * nunca é venda, pagamento, assinatura, nota, indicação nem família pagante.
 */
export const SCHOLARSHIP_POLICY_VERSION = 'sz-scholarship-v1'
/** Aviso de vencimento enviado a partir de sete dias antes do fim do período. */
export const SCHOLARSHIP_EXPIRING_NOTICE_DAYS = 7
export const MAX_SCHOLARSHIP_RENEWALS = 12

/** Dono do programa. A F1 opera só `platform`; patrocínio institucional é da F2, sem sentinela. */
export const ScholarshipOwnerSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('platform') }),
  z.strictObject({ kind: z.literal('institution'), institutionId: IdentityUuidSchema }),
])
export type ScholarshipOwner = Readonly<z.infer<typeof ScholarshipOwnerSchema>>

const LocalDateSchema = z.iso.date()
/**
 * Tamanho em caracteres (pontos de código), igual ao `char_length` do Postgres: emoji conta 1.
 * Com `.min/.max` (unidades UTF-16) um texto passaria aqui e falharia no banco.
 */
const text = (min: number, max: number) =>
  z
    .string()
    .max(max * 2)
    .trim()
    .refine((value) => {
      const length = [...value].length
      return length >= min && length <= max
    }, `Use de ${min} a ${max} caracteres.`)
const ProfileIdsSchema = z
  .array(IdentityUuidSchema)
  .min(1)
  .max(100)
  .refine((ids) => new Set(ids).size === ids.length, 'Perfil repetido.')
  .readonly()

export class ScholarshipScopeError extends Error {
  readonly code = 'SCHOLARSHIP_SCOPE_INVALID'
}

export type ScholarshipDelivery = Readonly<{
  resources: readonly ResourceRef[]
  actions: readonly AccessAction[]
  profileCapacity: number
}>

/**
 * Escopo no mesmo vocabulário das ofertas (`FamilyOfferBenefits`), convertido pela mesma regra da
 * entrega comercial: plano = Jornada + ferramentas (+ jogo), biblioteca = só a biblioteca publicada,
 * jogo ou ferramentas avulsos = só eles. Perfil extra (P1-06) e oficina (P1-16) ficam fora na F1.
 */
export function scholarshipDelivery(
  scope: Readonly<{
    benefits: z.infer<typeof FamilyOfferBenefitsSchema>
    libraryId: string | null
  }>,
): ScholarshipDelivery {
  const benefits = FamilyOfferBenefitsSchema.parse(scope.benefits)
  if (benefits.additionalProfileCapacity > 0)
    throw new ScholarshipScopeError('Perfil extra amplia um plano existente (P1-06).')
  if ((benefits.library === null) !== (scope.libraryId === null))
    throw new ScholarshipScopeError('Biblioteca exige o id publicado da biblioteca (P1-10).')
  let delivery: ReturnType<typeof benefitDelivery>
  try {
    delivery = benefitDelivery({
      benefits,
      quantity: 1,
      libraryId: scope.libraryId,
      parentComponentId: null,
    })
  } catch (error) {
    if (error instanceof BenefitDeliveryError) throw new ScholarshipScopeError(error.message)
    throw error
  }
  if (delivery.kind !== 'resource_access' || delivery.profileCapacity === null)
    throw new ScholarshipScopeError('A bolsa precisa conceder recursos a perfis da família.')
  return {
    resources: delivery.resources.map((resource) => ResourceRefSchema.parse(resource)),
    actions: [...delivery.actions],
    profileCapacity: delivery.profileCapacity,
  }
}

export const ScholarshipScopeSchema = z
  .strictObject({
    benefits: FamilyOfferBenefitsSchema,
    libraryId: IdentityUuidSchema.nullable(),
    /** Duração de cada período concedido, em meses civis de São Paulo. */
    periodMonths: z.number().int().min(1).max(12),
  })
  .superRefine((scope, ctx) => {
    try {
      scholarshipDelivery(scope)
    } catch (error) {
      if (!(error instanceof ScholarshipScopeError)) throw error
      ctx.addIssue({ code: 'custom', path: ['benefits'], message: error.message })
    }
  })
  .readonly()
export type ScholarshipScope = z.infer<typeof ScholarshipScopeSchema>

/** Escolhas publicadas do catálogo aberto; a concessão confere novamente o ID e o slug. */
export const ScholarshipLibraryQuerySchema = z.strictObject({
  afterId: IdentityUuidSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(100),
})
export type ScholarshipLibraryQuery = z.infer<typeof ScholarshipLibraryQuerySchema>
export const ScholarshipLibraryPageSchema = z
  .strictObject({
    items: z
      .array(
        z.strictObject({
          id: IdentityUuidSchema,
          slug: ActivityLibrarySlugSchema,
          title: z.string().trim().min(3).max(120),
        }),
      )
      .max(100)
      .readonly(),
    nextCursor: IdentityUuidSchema.nullable(),
  })
  .readonly()
export type ScholarshipLibraryPage = z.infer<typeof ScholarshipLibraryPageSchema>

export const ScholarshipRenewalSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('none') }),
  /** Renovação sempre por decisão da equipe, nunca automática, com saldo do orçamento. */
  z.strictObject({
    kind: z.literal('review'),
    maxRenewals: z.number().int().min(1).max(MAX_SCHOLARSHIP_RENEWALS),
  }),
])
export type ScholarshipRenewal = z.infer<typeof ScholarshipRenewalSchema>

export const ScholarshipProgramInputSchema = z.strictObject({
  /** Nome público: aparece para a família e no resumo financeiro. */
  name: text(3, 120),
  /** Critérios educacionais e elegibilidade do programa (texto da equipe, sem dado pessoal). */
  criteria: text(10, 2_000),
  eligibility: text(3, 1_000),
  scope: ScholarshipScopeSchema,
  renewal: ScholarshipRenewalSchema,
})
export type ScholarshipProgramInput = z.infer<typeof ScholarshipProgramInputSchema>

export const ScholarshipBudgetInputSchema = z
  .strictObject({
    /** Janela semiaberta `[startsOn, endsOn)` em datas civis de São Paulo. */
    startsOn: LocalDateSchema,
    endsOn: LocalDateSchema,
    placesLimit: z.number().int().min(1).max(100_000).nullable(),
    amountLimitCents: CentsSchema.min(1).nullable(),
    /** Valor de referência de cada período para o orçamento; não é preço nem receita. */
    awardValueCents: CentsSchema.min(1).nullable(),
  })
  .superRefine((budget, ctx) => {
    if (budget.placesLimit === null && budget.amountLimitCents === null)
      ctx.addIssue({ code: 'custom', message: 'Defina vagas, valor ou os dois.' })
    if ((budget.amountLimitCents === null) !== (budget.awardValueCents === null))
      ctx.addIssue({
        code: 'custom',
        path: ['awardValueCents'],
        message: 'Orçamento em valor exige o valor de referência de cada período.',
      })
    if (budget.endsOn <= budget.startsOn)
      ctx.addIssue({ code: 'custom', path: ['endsOn'], message: 'Janela inválida.' })
  })
  .readonly()
export type ScholarshipBudgetInput = z.infer<typeof ScholarshipBudgetInputSchema>

export const SCHOLARSHIP_PROGRAM_STATES = ['draft', 'active', 'closed'] as const
export const ScholarshipProgramStateSchema = z.enum(SCHOLARSHIP_PROGRAM_STATES)
export const SCHOLARSHIP_AWARD_STATES = [
  'pending',
  'active',
  'rejected',
  'canceled',
  'revoked',
  'ended',
] as const
export const ScholarshipAwardStateSchema = z.enum(SCHOLARSHIP_AWARD_STATES)
export type ScholarshipAwardState = z.infer<typeof ScholarshipAwardStateSchema>

const RestrictedNoteSchema = text(10, 2_000)
const OperationSchema = { operationId: IdentityUuidSchema }
const Versioned = { ...OperationSchema, expectedVersion: VersionSchema }

/* ---------- Comandos (todo efeito tem operationId; mudanças de estado, expectedVersion) ---------- */

export const CreateScholarshipProgramCommandSchema = z.strictObject({
  ...OperationSchema,
  owner: ScholarshipOwnerSchema,
  program: ScholarshipProgramInputSchema,
})
export type CreateScholarshipProgramCommand = z.infer<typeof CreateScholarshipProgramCommandSchema>
export const UpdateScholarshipProgramCommandSchema = z.strictObject({
  ...Versioned,
  program: ScholarshipProgramInputSchema,
})
export type UpdateScholarshipProgramCommand = z.infer<typeof UpdateScholarshipProgramCommandSchema>
export const TransitionScholarshipProgramCommandSchema = z.strictObject({
  ...Versioned,
  state: z.enum(['active', 'closed']),
})
export type TransitionScholarshipProgramCommand = z.infer<
  typeof TransitionScholarshipProgramCommandSchema
>
export const AddScholarshipBudgetCommandSchema = z.strictObject({
  ...Versioned,
  budget: ScholarshipBudgetInputSchema,
})
export type AddScholarshipBudgetCommand = z.infer<typeof AddScholarshipBudgetCommandSchema>
export const AdjustScholarshipBudgetCommandSchema = z
  .strictObject({
    ...Versioned,
    placesLimit: z.number().int().min(1).max(100_000).nullable(),
    amountLimitCents: CentsSchema.min(1).nullable(),
  })
  .refine((value) => value.placesLimit !== null || value.amountLimitCents !== null, {
    message: 'Defina vagas, valor ou os dois.',
  })
export type AdjustScholarshipBudgetCommand = z.infer<typeof AdjustScholarshipBudgetCommandSchema>

/** Indicação da equipe: a família vem do Auth pelo perfil, nunca do navegador. */
export const NominateScholarshipCommandSchema = z.strictObject({
  ...OperationSchema,
  programId: IdentityUuidSchema,
  profileIds: ProfileIdsSchema,
  justification: RestrictedNoteSchema,
})
export type NominateScholarshipCommand = z.infer<typeof NominateScholarshipCommandSchema>
export const ApproveScholarshipCommandSchema = z.strictObject(Versioned)
export type ApproveScholarshipCommand = z.infer<typeof ApproveScholarshipCommandSchema>
/** Recusar, cancelar, revogar e renovar guardam o motivo restrito junto da concessão. */
export const DecideScholarshipCommandSchema = z.strictObject({
  ...Versioned,
  reason: RestrictedNoteSchema,
})
export type DecideScholarshipCommand = z.infer<typeof DecideScholarshipCommandSchema>

export const SCHOLARSHIP_AWARD_FILTERS = ['pending', 'active', 'expiring', 'closed'] as const
export const ScholarshipAwardListQuerySchema = z.strictObject({
  filter: z.enum(SCHOLARSHIP_AWARD_FILTERS),
  programId: IdentityUuidSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  cursor: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,200}$/)
    .optional(),
})
export type ScholarshipAwardListQuery = z.infer<typeof ScholarshipAwardListQuerySchema>

/* ---------- Visões: cada papel recebe só o que precisa ---------- */

export const ScholarshipBudgetViewSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    programId: IdentityUuidSchema,
    startsOn: LocalDateSchema,
    endsOn: LocalDateSchema,
    placesLimit: z.number().int().nullable(),
    amountLimitCents: CentsSchema.nullable(),
    awardValueCents: CentsSchema.nullable(),
    placesReserved: z.number().int().nonnegative(),
    amountReservedCents: CentsSchema,
    version: VersionSchema,
  })
  .readonly()
export type ScholarshipBudgetView = z.infer<typeof ScholarshipBudgetViewSchema>

export const ScholarshipProgramViewSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    owner: ScholarshipOwnerSchema,
    name: z.string(),
    criteria: z.string(),
    eligibility: z.string(),
    scope: ScholarshipScopeSchema,
    renewal: ScholarshipRenewalSchema,
    state: ScholarshipProgramStateSchema,
    version: VersionSchema,
    budgets: z.array(ScholarshipBudgetViewSchema).readonly(),
    counts: z.strictObject({
      pending: z.number().int().nonnegative(),
      active: z.number().int().nonnegative(),
    }),
    createdAt: InstantSchema,
    updatedAt: InstantSchema,
  })
  .readonly()
export type ScholarshipProgramView = z.infer<typeof ScholarshipProgramViewSchema>

export const ScholarshipPeriodViewSchema = z
  .strictObject({ index: z.number().int().min(1), startsAt: InstantSchema, endsAt: InstantSchema })
  .readonly()

/** Visão da equipe sem justificativa nem motivos (lista, análise, painel). */
export const ScholarshipAwardAdminViewSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    programId: IdentityUuidSchema,
    programName: z.string(),
    familyId: IdentityUuidSchema,
    profileIds: ProfileIdsSchema,
    /** Termos imutáveis da indicação; não são os dados atuais do programa. */
    scope: ScholarshipScopeSchema,
    renewal: ScholarshipRenewalSchema,
    state: ScholarshipAwardStateSchema,
    version: VersionSchema,
    requestedBy: IdentityUuidSchema,
    decidedBy: IdentityUuidSchema.nullable(),
    decidedAt: InstantSchema.nullable(),
    period: ScholarshipPeriodViewSchema.nullable(),
    renewalsUsed: z.number().int().nonnegative(),
    renewable: z.boolean(),
    createdAt: InstantSchema,
    updatedAt: InstantSchema,
  })
  .readonly()
export type ScholarshipAwardAdminView = z.infer<typeof ScholarshipAwardAdminViewSchema>

export const SCHOLARSHIP_NOTE_KINDS = [
  'nomination',
  'rejection',
  'cancellation',
  'revocation',
  'renewal',
] as const
/** Única visão com a justificativa e os motivos: administração, rota própria e sem log. */
export const ScholarshipAwardRestrictedViewSchema = z
  .strictObject({
    award: ScholarshipAwardAdminViewSchema,
    notes: z
      .array(
        z.strictObject({
          kind: z.enum(SCHOLARSHIP_NOTE_KINDS),
          text: z.string(),
          authorUserId: IdentityUuidSchema,
          at: InstantSchema,
        }),
      )
      .readonly(),
  })
  .readonly()
export type ScholarshipAwardRestrictedView = z.infer<typeof ScholarshipAwardRestrictedViewSchema>

export const SCHOLARSHIP_OPERATION_KINDS = [
  'program_create',
  'program_update',
  'program_transition',
  'budget_add',
  'budget_adjust',
  'award_nominate',
  'award_approve',
  'award_reject',
  'award_cancel',
  'award_revoke',
  'award_renew',
  'award_end',
] as const
export const ScholarshipOperationKindSchema = z.enum(SCHOLARSHIP_OPERATION_KINDS)
export type ScholarshipOperationKind = z.infer<typeof ScholarshipOperationKindSchema>

/** Histórico da concessão: quem fez o quê e quando, sem o texto restrito. */
export const ScholarshipHistoryEntrySchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    kind: ScholarshipOperationKindSchema,
    actorUserId: IdentityUuidSchema.nullable(),
    at: InstantSchema,
  })
  .readonly()
export type ScholarshipHistoryEntry = z.infer<typeof ScholarshipHistoryEntrySchema>

/** Resumo financeiro: só agregados por programa e orçamento; nada de perfil, família ou motivo. */
export const ScholarshipFinanceSummarySchema = z
  .strictObject({
    generatedAt: InstantSchema,
    programs: z
      .array(
        z.strictObject({
          programId: IdentityUuidSchema,
          name: z.string(),
          ownerKind: z.enum(['platform', 'institution']),
          state: ScholarshipProgramStateSchema,
          activeAwards: z.number().int().nonnegative(),
          pendingAwards: z.number().int().nonnegative(),
          budgets: z
            .array(
              z.strictObject({
                budgetId: IdentityUuidSchema,
                startsOn: LocalDateSchema,
                endsOn: LocalDateSchema,
                placesLimit: z.number().int().nullable(),
                placesReserved: z.number().int().nonnegative(),
                amountLimitCents: CentsSchema.nullable(),
                amountReservedCents: CentsSchema,
              }),
            )
            .readonly(),
        }),
      )
      .readonly(),
  })
  .readonly()
export type ScholarshipFinanceSummary = z.infer<typeof ScholarshipFinanceSummarySchema>

/** O que a família vê: programa, cobertura, período e se pode ser renovada. */
export const FamilyScholarshipViewSchema = z
  .strictObject({
    awardId: IdentityUuidSchema,
    programName: z.string(),
    covers: z.strictObject({
      journey: z.boolean(),
      freeTools: z.boolean(),
      game: z.boolean(),
      library: z.boolean(),
      profileCapacity: z.number().int().min(1),
    }),
    profileIds: ProfileIdsSchema,
    state: z.enum(['active', 'ended', 'revoked']),
    period: ScholarshipPeriodViewSchema,
    renewable: z.boolean(),
  })
  .readonly()
export type FamilyScholarshipView = z.infer<typeof FamilyScholarshipViewSchema>
export const FamilyScholarshipsResponseSchema = z
  .strictObject({ items: z.array(FamilyScholarshipViewSchema).readonly() })
  .readonly()

/* ---------- Erros (taxonomia ApiError) ---------- */

export const SCHOLARSHIP_ERROR_STATUS = {
  SCHOLARSHIP_NOT_FOUND: 404,
  SCHOLARSHIP_VERSION_CONFLICT: 409,
  SCHOLARSHIP_INVALID_STATE: 409,
  SCHOLARSHIP_BUDGET_EXHAUSTED: 409,
  SCHOLARSHIP_OPERATION_CONFLICT: 409,
  SCHOLARSHIP_SAME_APPROVER: 403,
  SCHOLARSHIP_BENEFICIARY_NOT_ELIGIBLE: 422,
  SCHOLARSHIP_OWNER_NOT_AVAILABLE: 422,
  SCHOLARSHIP_SCOPE_INVALID: 422,
  SCHOLARSHIP_DEPENDENCY_UNAVAILABLE: 503,
} as const satisfies Record<string, number>
export type ScholarshipErrorCode = keyof typeof SCHOLARSHIP_ERROR_STATUS

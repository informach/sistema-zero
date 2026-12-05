import {
  type ActivityLibraryCommercialIdentity,
  ActivityLibraryCommercialIdentitySchema,
  activityLibraryCommercialIdentityText,
} from '@sistemazero/core/activity-library'
import {
  CentsSchema,
  InstantSchema,
  Sha256Schema,
  VersionSchema,
} from '@sistemazero/core/contracts'
import {
  FAMILY_PACKAGE_OFFER_CODES,
  FamilyOfferBenefitsSchema,
  type PriceSchedule,
  PriceScheduleSchema,
} from '@sistemazero/core/family-commerce'
import { sha256Hex } from '@sistemazero/core/security'
import { z } from 'zod'
import source from './family-pricing.source.json'

const positive = z.number().int().min(1).max(2_147_483_647)
const nonNegative = z.number().int().min(0).max(2_147_483_647)
// Faixa marginal da fonte: `to: null` é a faixa aberta final.
const seatBlock = z.strictObject({
  from: positive,
  to: positive.nullable(),
  monthly_cents_per_seat: CentsSchema,
})
const profileBlock = z.strictObject({
  from: positive,
  to: positive.nullable(),
  monthly_cents: CentsSchema,
})
const unitTier = z.strictObject({ min_units: positive, monthly_cents: CentsSchema })
const workshopFormat = z.strictObject({
  max_participants: positive,
  unit_tiers: z.array(unitTier).min(1),
  additional_block_cents: CentsSchema,
})
// Tudo é validado e campo desconhecido é recusado (fonte nova exige revisar este schema).
// Custos internos são aceitos na fonte, mas `familyPricingSource` os retira do read-model.
// Uma única configuração alimenta ofertas familiares (publicáveis) e tabelas preparadas (F2+).
export const FamilyPricingSourceSchema = z.strictObject({
  sourcePath: z.string().min(1),
  sourceSha256: Sha256Schema,
  publicationState: z.literal('hypothesis'),
  prices: z.strictObject({
    version: z.string().min(1),
    status: z.string().min(1),
    currency: z.literal('BRL'),
    native_profile_resources: z.array(z.enum(['avatar', 'personal_room'])).min(1),
    family_package: z.strictObject({
      monthly_cents: CentsSchema,
      annual_cents: CentsSchema,
      adults: positive,
      profiles: positive,
      digital_catalog: z.literal('all_published_during_term'),
      libraries_included: z.literal(true),
      free_tools_included: z.literal(true),
      arquipelago_included: z.literal(true),
      workshops_included: z.literal(false),
      annual_renewal: z.literal('new_acceptance'),
      annual_notice_days: z.array(positive).min(1),
    }),
    extra_profile: z.strictObject({
      monthly_cents: CentsSchema,
      annual_cents: CentsSchema,
      max_per_family: positive,
      term: z.literal('co_termed_prorata_by_days'),
    }),
    standalone_course_credit: z.strictObject({
      eligible: z.literal('one_standalone_course'),
      cap: z.literal('first_base_before_extras'),
      single_use: z.literal(true),
    }),
    pause_reminder_days: z.array(positive).min(1),
    grace: z.strictObject({ days: positive, retry_days: z.array(nonNegative).min(1) }),
    referral_bonus: z.strictObject({
      monthly_cents: CentsSchema,
      annual_cents: CentsSchema,
      scaling: z.literal('eligible_paid_over_list_price_capped'),
    }),
    withdrawal_days: positive,
    // Blocos institucionais e de oficinas preservados para a etapa Escola; não vendem à família.
    educational_base: z.strictObject({
      journey: z.literal('all_published_kids'),
      tools: z.literal('within_lesson'),
      community: z.literal('institution_local'),
      libraries_included: z.literal(false),
      free_tools_included: z.literal(false),
      game_included: z.literal(false),
      workshops_included: z.literal(false),
    }),
    partner_family_tiers: z
      .array(
        z.strictObject({
          min_paid_families: positive,
          max_paid_families: positive.nullable(),
          monthly_cents: CentsSchema,
          six_month_cents: CentsSchema,
        }),
      )
      .min(1),
    new_partner_program_policy: z.literal('first_band_without_fabricating_paid_families'),
    educational_flex: z.strictObject({
      monthly_cents_per_seat: CentsSchema,
      school_min_seats: positive,
      partner_min_seats: positive,
      notice_days: nonNegative,
    }),
    educational_reserved: z.strictObject({
      term_months: z.literal(12),
      min_seats: positive,
      calculation: z.literal('graduated'),
      marginal_blocks: z.array(seatBlock).min(1),
    }),
    library: z.strictObject({
      family_monthly_cents: CentsSchema,
      family_annual_cents: CentsSchema,
      family_profiles: positive,
      price_per_library: z.literal(true),
      catalog: z.literal('admin_managed_open_catalog'),
      example_topics: z.array(z.string().min(1)),
      scope: z.literal('all_current_and_new_published_during_term'),
      institution_blocks: z.array(profileBlock).min(1),
    }),
    free_tools: z.strictObject({ institution_blocks: z.array(profileBlock).min(1) }),
    arquipelago: z.strictObject({ sponsor_blocks: z.array(profileBlock).min(1) }),
    institution_addon_annual_rule: z.strictObject({
      term_months: z.literal(12),
      monthly_total_multiplier: positive,
      auto_renew: z.literal(false),
    }),
    institution_monthly_addon_cancellation: z.strictObject({
      effective: z.literal('end_of_paid_period'),
      extra_notice_days: nonNegative,
    }),
    institution_billing: z.strictObject({
      ordinary_cutoff_day: positive,
      statement_day: positive,
      ordinary_due_day: positive,
      initial_due_days: positive,
      initial_period: z.string().min(1),
      terminal_period: z.string().min(1),
      expansion: z.string().min(1),
      timezone: z.literal('America/Sao_Paulo'),
    }),
    institution_workshops: z.strictObject({
      calculation: z.literal('graduated'),
      participant_content_license_required: z.boolean(),
      onsite_unit_tiers: z.array(unitTier).min(1),
      online_formats: z.strictObject({ guided_group: workshopFormat, classroom: workshopFormat }),
      school_default_online_format: z.enum(['guided_group', 'classroom']),
      included_occurrences_per_month: positive,
      max_minutes_per_occurrence: positive,
      concurrent_rooms_per_unit: positive,
      educators_per_unit: positive,
      onsite_participants: positive,
      additional_occurrences_block: positive,
      onsite_additional_block_cents: CentsSchema,
      recording_included_by_default: z.boolean(),
    }),
    official_workshops: z.strictObject({
      online_seat_cents: CentsSchema,
      online_min_paid: positive,
      online_capacity: positive,
      online_private_group_cents: CentsSchema,
      onsite_seat_reference_cents: CentsSchema,
      onsite_min_paid_reference: positive,
      onsite_capacity: positive,
      formation_deadline_hours: positive,
      onsite_reference_condition: z.string().min(1),
      continuation_days: positive,
      consult_export_days: positive,
    }),
    cost_assumptions: z.record(z.string(), z.number()).optional(),
    official_workshop_cancellation: z.strictObject({
      guarantee_days: nonNegative,
      before_start: z.string().min(1),
      started_or_no_show: z.string().min(1),
      provider_failure: z.string().min(1),
      processing_target_business_days: positive,
    }),
  }),
})
export type FamilyPricingSource = z.infer<typeof FamilyPricingSourceSchema>

export const FamilyDraftBenefitsSchema = FamilyOfferBenefitsSchema
export type FamilyDraftBenefits = z.infer<typeof FamilyDraftBenefitsSchema>
export const FamilyDraftOfferSchema = z
  .strictObject({
    code: z.string().min(1).max(120),
    publicationState: z.literal('draft'),
    approvalState: z.enum(['hypothesis', 'simulation']),
    provenance: z
      .discriminatedUnion('kind', [
        z.strictObject({ kind: z.literal('source'), sourceSha256: Sha256Schema }),
        z.strictObject({
          kind: z.literal('simulation'),
          baseSourceSha256: Sha256Schema,
          parametersSha256: Sha256Schema,
        }),
      ])
      .readonly(),
    pricingMode: z.enum(['subscription', 'one_time']),
    billingIntervalMonths: z.literal(1).nullable(),
    accessPolicy: z
      .discriminatedUnion('mode', [
        z.strictObject({ mode: z.literal('billing_cycle') }),
        z.strictObject({
          mode: z.literal('fixed'),
          months: z.union([z.literal(6), z.literal(12)]),
        }),
      ])
      .readonly(),
    benefits: FamilyDraftBenefitsSchema,
    library: ActivityLibraryCommercialIdentitySchema.optional(),
    schedule: PriceScheduleSchema.readonly(),
  })
  .superRefine((draft, ctx) => {
    if (
      draft.library &&
      draft.library.fingerprint !== sha256Hex(activityLibraryCommercialIdentityText(draft.library))
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Impressão da biblioteca divergente da identidade congelada.',
      })
    if (
      draft.library &&
      (draft.benefits.library !== draft.library.slug ||
        draft.schedule.unit !== 'library_family_license')
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Biblioteca diferente do benefício ou unidade da oferta.',
      })
    if (
      (draft.pricingMode === 'subscription') !==
        (draft.billingIntervalMonths === 1 && draft.accessPolicy.mode === 'billing_cycle') ||
      (draft.pricingMode === 'one_time' &&
        (draft.billingIntervalMonths !== null || draft.accessPolicy.mode !== 'fixed'))
    )
      ctx.addIssue({ code: 'custom', message: 'Recorrência e vigência incompatíveis.' })
    if ((draft.approvalState === 'simulation') !== (draft.provenance.kind === 'simulation'))
      ctx.addIssue({
        code: 'custom',
        message: 'Proveniência incompatível com o estado de aprovação.',
      })
    if (
      draft.schedule.unit === 'additional_profile' &&
      (draft.schedule.calculation !== 'fixed' || draft.benefits.additionalProfileCapacity !== 1)
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Cada criança extra familiar exige preço fixo e capacidade de um perfil.',
      })
    if (draft.schedule.buyer !== 'family')
      ctx.addIssue({
        code: 'custom',
        message: 'Rascunho familiar não publica tabela institucional.',
      })
  })
  .readonly()
export type FamilyDraftOffer = z.infer<typeof FamilyDraftOfferSchema>

export function familyPricingSource(): FamilyPricingSource {
  const parsed = FamilyPricingSourceSchema.parse(source)
  const { cost_assumptions: _costs, ...prices } = parsed.prices
  return { ...parsed, prices }
}

/** Converte fonte aprovada para revisão em rascunhos; não altera ofertas vendidas nem ativa catálogo. */
type DraftOptions = Readonly<{
  scheduleIdForCode: (code: string) => string
  version: number
  validFrom: string
}>

/** Só o artefato empacotado pode alegar proveniência da fonte comercial. */
export function buildFamilyPriceDrafts(options: DraftOptions): readonly FamilyDraftOffer[] {
  const verified = familyPricingSource()
  return draftsFromParameters(verified, options, {
    kind: 'source',
    sourceSha256: verified.sourceSha256,
  })
}

/** Duas condições da biblioteca escolhida; nome/slug não determinam preço nem capacidade. */
export function buildFamilyLibraryPriceDrafts(
  libraryInput: ActivityLibraryCommercialIdentity,
  options: DraftOptions,
): readonly FamilyDraftOffer[] {
  const library = ActivityLibraryCommercialIdentitySchema.parse(libraryInput),
    verified = familyPricingSource()
  if (library.fingerprint !== sha256Hex(activityLibraryCommercialIdentityText(library)))
    throw new Error('Impressão dos metadados da biblioteca divergente.')
  return draftsFromParameters(
    verified,
    options,
    { kind: 'source', sourceSha256: verified.sourceSha256 },
    library,
  )
}

/** Simulação não vira revisão publicável com o hash de uma fonte que não contém seus parâmetros. */
export function simulateFamilyPriceDrafts(
  input: FamilyPricingSource,
  options: DraftOptions,
): readonly FamilyDraftOffer[] {
  const parsed = FamilyPricingSourceSchema.parse(input)
  return draftsFromParameters(parsed, options, {
    kind: 'simulation',
    baseSourceSha256: parsed.sourceSha256,
    parametersSha256: sha256Hex(JSON.stringify(parsed.prices)),
  })
}

function draftsFromParameters(
  input: FamilyPricingSource,
  options: DraftOptions,
  provenance: FamilyDraftOffer['provenance'],
  library?: ActivityLibraryCommercialIdentity,
): readonly FamilyDraftOffer[] {
  const parsed = FamilyPricingSourceSchema.parse(input)
  const prices = parsed.prices
  const version = VersionSchema.parse(options.version)
  const validFrom = InstantSchema.parse(options.validFrom)
  const empty: FamilyDraftBenefits = {
    familyProfileCapacity: 0,
    libraryProfileCapacity: 0,
    additionalProfileCapacity: 0,
    journey: false,
    globalCommunity: false,
    freeTools: false,
    game: false,
    library: null,
    includesNewLibraryPublications: false,
    digitalCatalog: false,
  }
  const drafts: FamilyDraftOffer[] = []
  function add(
    code: string,
    cents: number,
    months: 1 | 12,
    unit: PriceSchedule['unit'],
    benefits: FamilyDraftBenefits,
  ) {
    const schedule = PriceScheduleSchema.parse({
      id: options.scheduleIdForCode(code),
      version,
      currency: 'BRL',
      buyer: 'family',
      unit,
      calculation: 'fixed',
      minimumQuantity: 1,
      bands: [{ from: 1, through: null, unitPriceCents: cents }],
      quantityAuthority: 'purchased_quantity',
      validFrom,
      validThrough: null,
      zeroQuantityPolicy: 'reject',
      policyVersion: prices.version,
    })
    drafts.push(
      Object.freeze({
        code,
        publicationState: 'draft',
        approvalState: provenance.kind === 'source' ? 'hypothesis' : 'simulation',
        provenance: Object.freeze(provenance),
        pricingMode: months === 1 ? 'subscription' : 'one_time',
        billingIntervalMonths: months === 1 ? 1 : null,
        accessPolicy:
          months === 1
            ? Object.freeze({ mode: 'billing_cycle' })
            : Object.freeze({ mode: 'fixed', months }),
        benefits: Object.freeze(benefits),
        ...(library ? { library } : {}),
        schedule: Object.freeze(schedule),
      }),
    )
  }
  if (library) {
    const benefits = {
      ...empty,
      libraryProfileCapacity: prices.library.family_profiles,
      library: library.slug,
      includesNewLibraryPublications: true,
    }
    add(
      `biblioteca-${library.libraryId}-mensal-v2`,
      prices.library.family_monthly_cents,
      1,
      'library_family_license',
      benefits,
    )
    add(
      `biblioteca-${library.libraryId}-12-meses-v2`,
      prices.library.family_annual_cents,
      12,
      'library_family_license',
      benefits,
    )
    if (new Set(drafts.map((draft) => draft.schedule.id)).size !== drafts.length)
      throw new Error('Cada tabela comercial exige uma identidade distinta.')
    return Object.freeze(drafts)
  }
  // Pacote familiar (proposta Família): um só produto nas duas portas, com o catálogo digital inteiro.
  const familyPackage = {
    ...empty,
    familyProfileCapacity: prices.family_package.profiles,
    journey: true,
    globalCommunity: true,
    freeTools: true,
    game: true,
    digitalCatalog: true,
  }
  add(
    FAMILY_PACKAGE_OFFER_CODES.mensal.base,
    prices.family_package.monthly_cents,
    1,
    'family_contract',
    familyPackage,
  )
  add(
    FAMILY_PACKAGE_OFFER_CODES.anual.base,
    prices.family_package.annual_cents,
    12,
    'family_contract',
    familyPackage,
  )
  // A criança extra acompanha a periodicidade e o término da base; a fração por dias restantes
  // é calculada na entrada em base existente (`prorateByRemainingDays`).
  const extra = { ...empty, additionalProfileCapacity: 1 }
  add(
    FAMILY_PACKAGE_OFFER_CODES.mensal.extra,
    prices.extra_profile.monthly_cents,
    1,
    'additional_profile',
    extra,
  )
  add(
    FAMILY_PACKAGE_OFFER_CODES.anual.extra,
    prices.extra_profile.annual_cents,
    12,
    'additional_profile',
    extra,
  )
  if (new Set(drafts.map((draft) => draft.schedule.id)).size !== drafts.length)
    throw new Error('Cada tabela comercial exige uma identidade distinta.')
  return Object.freeze(drafts)
}

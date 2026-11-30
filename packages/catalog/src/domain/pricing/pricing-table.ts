import {
  CentsSchema,
  InstantSchema,
  Sha256Schema,
  VersionSchema,
} from '@sistemazero/core/contracts'
import { type PriceSchedule, PriceScheduleSchema } from '@sistemazero/core/family-commerce'
import { sha256Hex } from '@sistemazero/core/security'
import { z } from 'zod'
import source from './family-pricing.source.json'

const positive = z.number().int().min(1).max(2_147_483_647)
// Somente estes campos entram nos rascunhos familiares. Custos e regras B2B do
// documento exportado ficam fora do read-model comercial consumido pela aplicação.
export const FamilyPricingSourceSchema = z.object({
  sourcePath: z.string().min(1),
  sourceSha256: Sha256Schema,
  publicationState: z.literal('hypothesis'),
  prices: z.object({
    version: z.string().min(1),
    currency: z.literal('BRL'),
    family_complete: z.object({
      monthly_cents: CentsSchema,
      annual_cents: CentsSchema,
      profiles: positive,
      arquipelago_included: z.literal(true),
      free_tools_included: z.literal(true),
      libraries_included: z.literal(false),
    }),
    extra_profile: z.object({
      monthly_cents: CentsSchema,
      six_month_cents: CentsSchema,
      annual_cents: CentsSchema,
    }),
    library: z.object({
      family_monthly_cents: CentsSchema,
      family_annual_cents: CentsSchema,
      family_profiles: positive,
      price_per_library: z.literal(true),
      scope: z.literal('all_current_and_new_published_during_term'),
    }),
    free_tools: z.object({
      monthly_cents_per_profile: CentsSchema,
      annual_cents_per_profile: CentsSchema,
    }),
    arquipelago: z.object({
      monthly_cents_per_profile: CentsSchema,
      annual_cents_per_profile: CentsSchema,
    }),
  }),
})
export type FamilyPricingSource = z.infer<typeof FamilyPricingSourceSchema>

export type FamilyDraftBenefits = Readonly<{
  familyProfileCapacity: number
  libraryProfileCapacity: number
  additionalProfileCapacity: number
  journey: boolean
  globalCommunity: boolean
  freeTools: boolean
  game: boolean
  library: 'school' | 'autonomy_coexistence' | null
  includesNewLibraryPublications: boolean
}>
export type FamilyDraftOffer = Readonly<{
  code: string
  publicationState: 'draft'
  approvalState: 'hypothesis' | 'simulation'
  provenance: Readonly<
    | { kind: 'source'; sourceSha256: string }
    | { kind: 'simulation'; baseSourceSha256: string; parametersSha256: string }
  >
  pricingMode: 'subscription' | 'one_time'
  billingIntervalMonths: 1 | null
  accessPolicy: Readonly<{ mode: 'billing_cycle' } | { mode: 'fixed'; months: 6 | 12 }>
  benefits: FamilyDraftBenefits
  schedule: PriceSchedule
}>

export function familyPricingSource(): FamilyPricingSource {
  return FamilyPricingSourceSchema.parse(source)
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
  }
  const drafts: FamilyDraftOffer[] = []
  function add(
    code: string,
    cents: number,
    months: 1 | 6 | 12,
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
        schedule: Object.freeze(schedule),
      }),
    )
  }
  const complete = {
    ...empty,
    familyProfileCapacity: prices.family_complete.profiles,
    journey: true,
    globalCommunity: true,
    freeTools: true,
    game: true,
  }
  add(
    'familia-completa-mensal-v1',
    prices.family_complete.monthly_cents,
    1,
    'family_contract',
    complete,
  )
  add(
    'familia-completa-12-meses-v1',
    prices.family_complete.annual_cents,
    12,
    'family_contract',
    complete,
  )
  for (const [months, cents] of [
    [1, prices.extra_profile.monthly_cents],
    [6, prices.extra_profile.six_month_cents],
    [12, prices.extra_profile.annual_cents],
  ] as const)
    add(`perfil-extra-${months}-meses-v1`, cents, months, 'family_contract', {
      ...empty,
      additionalProfileCapacity: 1,
    })
  for (const library of ['school', 'autonomy_coexistence'] as const) {
    const benefits = {
      ...empty,
      libraryProfileCapacity: prices.library.family_profiles,
      library,
      includesNewLibraryPublications: true,
    }
    add(
      `biblioteca-${library}-mensal-v1`,
      prices.library.family_monthly_cents,
      1,
      'library_family_license',
      benefits,
    )
    add(
      `biblioteca-${library}-12-meses-v1`,
      prices.library.family_annual_cents,
      12,
      'library_family_license',
      benefits,
    )
  }
  for (const [kind, monthly, annual, unit, benefits] of [
    [
      'arquipelago',
      prices.arquipelago.monthly_cents_per_profile,
      prices.arquipelago.annual_cents_per_profile,
      'game_profile',
      { ...empty, game: true },
    ],
    [
      'ferramentas-livres',
      prices.free_tools.monthly_cents_per_profile,
      prices.free_tools.annual_cents_per_profile,
      'free_tool_profile',
      { ...empty, freeTools: true },
    ],
  ] as const) {
    add(`${kind}-mensal-v1`, monthly, 1, unit, benefits)
    add(`${kind}-12-meses-v1`, annual, 12, unit, benefits)
  }
  if (new Set(drafts.map((draft) => draft.schedule.id)).size !== drafts.length)
    throw new Error('Cada tabela comercial exige uma identidade distinta.')
  return Object.freeze(drafts)
}

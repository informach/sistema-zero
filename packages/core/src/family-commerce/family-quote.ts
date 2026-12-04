import { z } from 'zod'
import { ActivityLibrarySlugSchema } from '../activity-library/materials'
import { InstantSchema, PolicyVersionSchema, Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { type FamilyOfferBenefits, FamilyOfferBenefitsSchema } from './benefits'
import { type PriceUnit, PriceUnitSchema, PricingQuoteSnapshotSchema } from './pricing'
import { ProrationMemorySchema } from './proration'

export const CommercialTermsSchema = z
  .strictObject({
    version: PolicyVersionSchema,
    sha256: Sha256Schema,
    documentUrl: z
      .url()
      .refine((url) => new URL(url).protocol === 'https:', 'Termos exigem HTTPS.'),
  })
  .readonly()

/** Versão das regras de elegibilidade aplicadas pelo Catalog ao emitir a cotação. */
export const FAMILY_QUOTE_ELIGIBILITY_POLICY = 'family-quote-eligibility-v1'
/** Aumento de preço na renovação recorrente exige aviso e novo aceite (capítulo 09). */
export const FAMILY_PRICE_INCREASE_NOTICE_DAYS = 30
/** Tolerância de relógio entre o checkout que mede a cobertura e o Catalog que cota. */
export const FAMILY_COVERAGE_CLOCK_SKEW_SECONDS = 30

const profileCount = z.number().int().min(0).max(100_000)

/**
 * Plano base comprado pela família, com o período que está valendo agora (proposta Família:
 * a criança extra acompanha a periodicidade e o término da base). Vem das fontes de compra do
 * Members; plano de parceria ou legado não tem base e não recebe criança extra por aqui.
 */
export const FamilyPlanBaseSchema = z
  .strictObject({
    licenseId: IdentityUuidSchema,
    licenseVersion: VersionSchema,
    pricingMode: z.enum(['one_time', 'subscription']),
    periodStart: InstantSchema,
    periodEnd: InstantSchema,
    /** Crianças extras já ligadas a esta base no período atual. */
    extraProfiles: profileCount,
  })
  .refine(
    (base) => Date.parse(base.periodEnd) > Date.parse(base.periodStart),
    'Período da base inválido.',
  )
  .readonly()
export type FamilyPlanBase = z.infer<typeof FamilyPlanBaseSchema>
/**
 * Crianças extras por base familiar (proposta Família: "até 3 extras"). O Catalog cobra pelo
 * `max_per_family` da tabela oficial e o Members confere este teto na entrega; um teste do
 * Catalog prova que os dois são iguais.
 */
export const FAMILY_EXTRA_PROFILES_MAX = 3
/** Bibliotecas são livres (P1-10); o teto só limita a cotação, sem lista fixa de tipos. */
export const FAMILY_QUOTE_MAX_LIBRARIES = 20

/** Escopo mínimo de uma cotação persistida; leitura interna sem reservar ou aceitar a compra. */
export const FamilyQuoteLibrarySelectionSchema = z
  .array(ActivityLibrarySlugSchema)
  .max(FAMILY_QUOTE_MAX_LIBRARIES)
  .refine((values) => new Set(values).size === values.length, 'Biblioteca repetida.')
  .readonly()
export const FamilyQuoteScopeRequestSchema = z
  .strictObject({
    quoteId: IdentityUuidSchema,
    checkoutContextId: IdentityUuidSchema,
  })
  .readonly()
export type FamilyQuoteScopeRequest = z.infer<typeof FamilyQuoteScopeRequestSchema>
export const FamilyQuoteLibraryScopeSchema = z
  .strictObject({
    ...FamilyQuoteScopeRequestSchema.unwrap().shape,
    libraries: FamilyQuoteLibrarySelectionSchema,
  })
  .readonly()
export type FamilyQuoteLibraryScope = z.infer<typeof FamilyQuoteLibraryScopeSchema>

/**
 * Cobertura vigente da família, informada pelo checkout interno a partir das fontes
 * de direito (P1-03). O Catalog não mede a cobertura em outro serviço: decide sobre esta prova e
 * a congela na cotação. Nunca vem do navegador.
 */
export const FamilyQuoteCoverageSchema = z
  .strictObject({
    asOf: InstantSchema,
    /** Plano familiar vigente (direto, parceria ou legado) e o que ele já inclui. */
    activeFamilyPlan: z
      .strictObject({
        includesGame: z.boolean(),
        includesFreeTools: z.boolean(),
        /** O plano vigente já cobre todos os cursos e bibliotecas da família. */
        includesDigitalCatalog: z.boolean(),
        /** Ausente nos documentos anteriores; `null` quando o plano não é uma compra direta. */
        base: FamilyPlanBaseSchema.nullable().optional(),
      })
      .readonly()
      .nullable(),
    admittedProfiles: profileCount,
    gameCoveredProfiles: profileCount,
    freeToolsCoveredProfiles: profileCount,
    libraries: z
      .array(
        z
          .strictObject({ library: ActivityLibrarySlugSchema, coveredProfiles: profileCount })
          .readonly(),
      )
      .max(FAMILY_QUOTE_MAX_LIBRARIES)
      .readonly(),
  })
  .superRefine((coverage, ctx) => {
    const covered = [
      coverage.gameCoveredProfiles,
      coverage.freeToolsCoveredProfiles,
      ...coverage.libraries.map((library) => library.coveredProfiles),
    ]
    if (covered.some((count) => count > coverage.admittedProfiles))
      ctx.addIssue({ code: 'custom', message: 'Cobertura acima dos perfis admitidos.' })
    if (
      new Set(coverage.libraries.map((library) => library.library)).size !==
      coverage.libraries.length
    )
      ctx.addIssue({ code: 'custom', path: ['libraries'], message: 'Biblioteca repetida.' })
  })
  .readonly()
export type FamilyQuoteCoverage = z.infer<typeof FamilyQuoteCoverageSchema>

/** Renovação por componente: recorrente renova no mesmo termo; antecipado só por nova compra. */
export const FamilyComponentRenewalSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('automatic_cycle'),
      intervalMonths: z.literal(1),
      terms: CommercialTermsSchema,
      priceIncreaseNoticeDays: z.literal(FAMILY_PRICE_INCREASE_NOTICE_DAYS),
    }),
    z.strictObject({ kind: z.literal('none') }),
  ])
  .readonly()
export type FamilyComponentRenewal = z.infer<typeof FamilyComponentRenewalSchema>

/** A unidade cobrada precisa corresponder aos benefícios congelados da revisão. */
export function unitMatchesBenefits(unit: PriceUnit, benefits: FamilyOfferBenefits): boolean {
  const onlyAddon =
    benefits.familyProfileCapacity === 0 &&
    benefits.additionalProfileCapacity === 0 &&
    benefits.library === null &&
    !benefits.journey
  switch (unit) {
    case 'family_contract':
      return benefits.familyProfileCapacity > 0
    case 'additional_profile':
      return benefits.additionalProfileCapacity > 0
    case 'library_family_license':
      return benefits.library !== null && benefits.libraryProfileCapacity > 0
    case 'game_profile':
      return onlyAddon && benefits.game && !benefits.freeTools
    case 'free_tool_profile':
      return onlyAddon && benefits.freeTools && !benefits.game
    default:
      return false
  }
}

/** Catálogo congela as referências; o aceite do comprador é registrado pelo checkout. */
export const FamilyPricingQuoteSchema = z
  .strictObject({
    checkoutContextId: IdentityUuidSchema,
    snapshot: PricingQuoteSnapshotSchema,
    eligibility: z
      .strictObject({
        policyVersion: z.literal(FAMILY_QUOTE_ELIGIBILITY_POLICY),
        coverage: FamilyQuoteCoverageSchema,
      })
      .readonly(),
    components: z
      .array(
        z
          .strictObject({
            componentId: IdentityUuidSchema,
            priceRevisionId: IdentityUuidSchema,
            productId: IdentityUuidSchema,
            offerId: IdentityUuidSchema,
            offerRevision: VersionSchema,
            priceSourceSha256: Sha256Schema,
            description: z.string().trim().min(1).max(500),
            unit: PriceUnitSchema,
            benefits: FamilyOfferBenefitsSchema,
            /** Destino factual de biblioteca; ausente somente nos documentos históricos. */
            libraryBinding: z
              .strictObject({
                libraryId: IdentityUuidSchema,
                slug: ActivityLibrarySlugSchema,
              })
              .readonly()
              .optional(),
            quantity: z.number().int().min(1).max(100_000),
            /**
             * Criança extra numa base em andamento: entra no contrato da base, termina junto com
             * ela e paga a fração dos dias restantes sobre o período cheio de referência.
             */
            coTerm: z
              .strictObject({
                licenseId: IdentityUuidSchema,
                licenseVersion: VersionSchema,
                proration: ProrationMemorySchema,
              })
              .readonly()
              .optional(),
            pricingMode: z.enum(['one_time', 'subscription']),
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
            autoRenew: z.boolean(),
            terms: CommercialTermsSchema,
            renewal: FamilyComponentRenewalSchema,
            guaranteeDays: z.number().int().min(0).max(365),
            paymentMethods: z
              .array(z.enum(['pix', 'card']))
              .min(1)
              .max(2)
              .readonly(),
            installmentsMax: z.literal(1),
          })
          .readonly(),
      )
      .min(1)
      .max(100)
      .readonly(),
  })
  .superRefine((quote, ctx) => {
    const lines = new Map(quote.snapshot.lines.map((line) => [line.componentId, line]))
    if (
      quote.components.length !== lines.size ||
      new Set(quote.components.map((component) => component.componentId)).size !==
        quote.components.length
    )
      ctx.addIssue({ code: 'custom', message: 'Componentes não correspondem às linhas cotadas.' })
    if (
      Date.parse(quote.eligibility.coverage.asOf) >
      Date.parse(quote.snapshot.quotedAt) + FAMILY_COVERAGE_CLOCK_SKEW_SECONDS * 1_000
    )
      ctx.addIssue({
        code: 'custom',
        path: ['eligibility'],
        message: 'Cobertura posterior à emissão da cotação.',
      })
    for (const component of quote.components) {
      if (component.libraryBinding && component.libraryBinding.slug !== component.benefits.library)
        ctx.addIssue({
          code: 'custom',
          message: 'Vínculo de biblioteca diferente do benefício cotado.',
        })
      if (
        new Set(component.paymentMethods).size !== component.paymentMethods.length ||
        (component.pricingMode === 'subscription' &&
          (component.paymentMethods.length !== 1 || component.paymentMethods[0] !== 'card'))
      )
        ctx.addIssue({
          code: 'custom',
          message: 'Meios de pagamento incompatíveis com a recorrência.',
        })
      if (lines.get(component.componentId)?.billableQuantity !== component.quantity)
        ctx.addIssue({ code: 'custom', message: 'Quantidade não corresponde à linha cotada.' })
      if (
        (component.pricingMode === 'subscription') !==
          (component.accessPolicy.mode === 'billing_cycle' &&
            component.billingIntervalMonths === 1) ||
        (component.pricingMode === 'one_time' &&
          (component.billingIntervalMonths !== null || component.accessPolicy.mode !== 'fixed'))
      )
        ctx.addIssue({ code: 'custom', message: 'Recorrência e vigência incompatíveis.' })
      const recurring = component.pricingMode === 'subscription'
      if (
        component.autoRenew !== recurring ||
        (component.renewal.kind === 'automatic_cycle') !== recurring
      )
        ctx.addIssue({
          code: 'custom',
          message: 'Renovação automática só existe na assinatura recorrente.',
        })
      if (
        component.renewal.kind === 'automatic_cycle' &&
        (component.renewal.terms.version !== component.terms.version ||
          component.renewal.terms.sha256 !== component.terms.sha256 ||
          component.renewal.terms.documentUrl !== component.terms.documentUrl)
      )
        ctx.addIssue({
          code: 'custom',
          message: 'Renovação recorrente segue os termos aceitos na aquisição.',
        })
      if (!unitMatchesBenefits(component.unit, component.benefits))
        ctx.addIssue({
          code: 'custom',
          message: 'Unidade cobrada incompatível com os benefícios do componente.',
        })
      const coTermIssue = coTermProblem(
        component,
        lines.get(component.componentId),
        quote.eligibility.coverage,
        quote.snapshot.quotedAt,
      )
      if (coTermIssue) ctx.addIssue({ code: 'custom', path: ['components'], message: coTermIssue })
    }
  })
  .readonly()
export type FamilyPricingQuote = z.infer<typeof FamilyPricingQuoteSchema>

type QuoteLine = z.infer<typeof PricingQuoteSnapshotSchema>['lines'][number]
type CoTermCandidate = Readonly<{
  unit: PriceUnit
  pricingMode: 'one_time' | 'subscription'
  coTerm?:
    | Readonly<{
        licenseId: string
        licenseVersion: number
        proration: z.infer<typeof ProrationMemorySchema>
      }>
    | undefined
}>

/**
 * Criança extra com base vigente só existe coterminal, com a memória de cálculo batendo com a
 * linha cotada (bruto = referência, líquido = cobrado, desconto = a diferença) e com a base
 * congelada na mesma cotação. Sem base vigente, o extra acompanha o plano do carrinho.
 */
function coTermProblem(
  component: CoTermCandidate,
  line: QuoteLine | undefined,
  coverage: FamilyQuoteCoverage,
  quotedAt: string,
): string | null {
  const plan = coverage.activeFamilyPlan
  const coTerm = component.coTerm
  if (!coTerm)
    return component.unit === 'additional_profile' && plan
      ? 'Criança extra em plano vigente precisa terminar junto com a base.'
      : null
  const base = plan?.base
  const memory = coTerm.proration
  if (component.unit !== 'additional_profile' || !base || !line)
    return 'Só a criança extra de uma base vigente é coterminal.'
  if (
    base.licenseId !== coTerm.licenseId ||
    base.licenseVersion !== coTerm.licenseVersion ||
    base.pricingMode !== component.pricingMode ||
    Date.parse(base.periodStart) !== Date.parse(memory.referenceStart) ||
    Date.parse(base.periodEnd) !== Date.parse(memory.referenceEnd) ||
    Date.parse(memory.componentStart) !== Date.parse(quotedAt)
  )
    return 'Criança extra fora do período da base cotada.'
  if (
    line.grossCents !== memory.referenceCents ||
    line.netCents !== memory.chargedCents ||
    line.discountCents !== line.grossCents - line.netCents
  )
    return 'Valor proporcional divergente da memória de cálculo.'
  return null
}

export const FamilyQuoteClaimSchema = z
  .strictObject({
    quoteId: IdentityUuidSchema,
    checkoutContextId: IdentityUuidSchema,
    orderId: IdentityUuidSchema,
    // Reserva do catálogo; o aceite dos termos pela família é um registro próprio do checkout.
    claimedAt: InstantSchema,
  })
  .readonly()
export type FamilyQuoteClaim = z.infer<typeof FamilyQuoteClaimSchema>

/** Projeção pura: só pode ser usada como fonte pelo dono da cotação persistida. */
export function familyQuoteLibraryScope(quote: FamilyPricingQuote): FamilyQuoteLibraryScope {
  return FamilyQuoteLibraryScopeSchema.parse({
    quoteId: quote.snapshot.id,
    checkoutContextId: quote.checkoutContextId,
    libraries: [
      ...new Set(quote.components.flatMap((c) => (c.benefits.library ? [c.benefits.library] : []))),
    ].sort(),
  })
}

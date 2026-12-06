import { InstantSchema, PolicyVersionSchema, VersionSchema } from '@sistemazero/core/contracts'
import { DomainError } from '@sistemazero/core/errors'
import {
  CommercialTermsSchema,
  calculateSchedulePrice,
  FAMILY_PRICE_INCREASE_NOTICE_DAYS,
  FAMILY_QUOTE_ELIGIBILITY_POLICY,
  type FamilyPricingQuote,
  FamilyPricingQuoteSchema,
  FamilyQuoteCoverageSchema,
  familyAnnualRenewal,
  prorateByRemainingDays,
} from '@sistemazero/core/family-commerce'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { familyQuoteIneligibility } from './family-quote-eligibility'
import { FamilyDraftOfferSchema } from './pricing-table'

export const FamilyPriceRevisionSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    offerId: IdentityUuidSchema,
    productId: IdentityUuidSchema,
    description: z.string().trim().min(1).max(500),
    revision: VersionSchema,
    draft: FamilyDraftOfferSchema,
    terms: CommercialTermsSchema,
    guaranteeDays: z.number().int().min(0).max(365),
    createdAt: InstantSchema,
    createdBy: IdentityUuidSchema,
  })
  .superRefine((revision, ctx) => {
    if (revision.draft.schedule.version !== revision.revision)
      ctx.addIssue({ code: 'custom', message: 'Versão da tabela diferente da revisão.' })
    if (
      revision.draft.provenance.kind !== 'source' ||
      revision.draft.approvalState !== 'hypothesis'
    )
      ctx.addIssue({ code: 'custom', message: 'Simulação não é revisão comercial publicável.' })
  })
  .readonly()
export type FamilyPriceRevision = z.infer<typeof FamilyPriceRevisionSchema>

export const FamilyPriceDraftCommandSchema = z.strictObject({
  revisionId: IdentityUuidSchema,
  offerId: IdentityUuidSchema,
  expectedPreviousRevision: z.number().int().min(0).max(2_147_483_646),
  actorUserId: IdentityUuidSchema,
  sourceCode: z.string().min(1).max(120),
  terms: CommercialTermsSchema,
  guaranteeDays: z.number().int().min(0).max(365),
})
export type FamilyPriceDraftCommand = z.infer<typeof FamilyPriceDraftCommandSchema>
export const PublishFamilyPriceSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  revisionId: IdentityUuidSchema,
  expectedHeadId: IdentityUuidSchema.nullable(),
  actorUserId: IdentityUuidSchema,
  pricingApprovalRecordRef: IdentityUuidSchema,
  deliveryQualificationRecordRef: IdentityUuidSchema,
})
export type PublishFamilyPrice = z.infer<typeof PublishFamilyPriceSchema>
export const WithdrawFamilyPriceSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  revisionId: IdentityUuidSchema,
  actorUserId: IdentityUuidSchema,
  reason: z.string().trim().min(1).max(500),
})
export type WithdrawFamilyPrice = z.infer<typeof WithdrawFamilyPriceSchema>

export const QuoteFamilyPricesSchema = z
  .strictObject({
    quoteId: IdentityUuidSchema,
    checkoutContextId: IdentityUuidSchema,
    items: z
      .array(
        z.strictObject({
          offerId: IdentityUuidSchema,
          quantity: z.number().int().min(1).max(100_000),
        }),
      )
      .min(1)
      .max(100),
    coverage: FamilyQuoteCoverageSchema,
  })
  .refine(
    (command) => new Set(command.items.map((item) => item.offerId)).size === command.items.length,
    'Uma oferta deve aparecer uma vez, com sua quantidade total.',
  )
export type QuoteFamilyPrices = z.infer<typeof QuoteFamilyPricesSchema>
/** A reserva reconfere a elegibilidade com a cobertura medida agora pelo checkout. */
export const ClaimFamilyQuoteSchema = z.strictObject({
  quoteId: IdentityUuidSchema,
  checkoutContextId: IdentityUuidSchema,
  orderId: IdentityUuidSchema,
  coverage: FamilyQuoteCoverageSchema,
})
export type ClaimFamilyQuote = z.infer<typeof ClaimFamilyQuoteSchema>

export class FamilyPricingError extends DomainError {
  constructor(
    readonly code:
      | 'FAMILY_PRICE_CONFLICT'
      | 'FAMILY_PRICE_UNAVAILABLE'
      | 'FAMILY_QUOTE_NOT_FOUND'
      | 'FAMILY_QUOTE_EXPIRED'
      | 'FAMILY_QUOTE_CLAIMED'
      | 'FAMILY_QUOTE_NOT_ELIGIBLE'
      | 'FAMILY_PRICE_APPROVAL_INVALID'
      | 'FAMILY_COMMERCE_DISABLED'
      | 'FAMILY_PRICING_NOT_CONFIGURED',
    message: string,
  ) {
    super(message)
  }
}

/** Fatos vêm da revisão persistida, não de valores enviados pela página. */
export function buildFamilyQuote(
  command: QuoteFamilyPrices,
  revisions: readonly FamilyPriceRevision[],
  options: {
    now: Date
    ttlSeconds: number
    availabilityEndsAt: string | null
    checkoutTermsVersion: string
    newId: () => string
  },
): FamilyPricingQuote {
  const parsed = QuoteFamilyPricesSchema.parse(command)
  const quotedAt = options.now.toISOString()
  const checkoutTermsVersion = PolicyVersionSchema.parse(options.checkoutTermsVersion)
  if (!Number.isInteger(options.ttlSeconds) || options.ttlSeconds < 1 || options.ttlSeconds > 3_600)
    throw new Error('Validade da cotação inválida.')
  const byOffer = new Map(
    revisions.map((revision) => [revision.offerId, FamilyPriceRevisionSchema.parse(revision)]),
  )
  if (byOffer.size !== revisions.length || revisions.length !== parsed.items.length)
    throw new FamilyPricingError(
      'FAMILY_PRICE_UNAVAILABLE',
      'Não foi possível resolver todas as ofertas.',
    )
  if (revisions.filter((revision) => revision.draft.benefits.familyProfileCapacity > 0).length > 1)
    throw new FamilyPricingError(
      'FAMILY_PRICE_UNAVAILABLE',
      'Escolha um plano base para esta família.',
    )
  for (const item of parsed.items) {
    const revision = byOffer.get(item.offerId)
    // Um plano base atende uma família. Licenças adicionais de biblioteca têm quantidade própria.
    if (revision && revision.draft.benefits.familyProfileCapacity > 0 && item.quantity !== 1)
      throw new FamilyPricingError(
        'FAMILY_PRICE_UNAVAILABLE',
        'Selecione um contrato ou uma licença por biblioteca.',
      )
  }
  const ineligible = familyQuoteIneligibility(
    parsed.items.flatMap((item) => {
      const revision = byOffer.get(item.offerId)
      return revision ? [{ draft: revision.draft, quantity: item.quantity }] : []
    }),
    parsed.coverage,
    { now: options.now, maxCoverageAgeSeconds: options.ttlSeconds },
  )
  if (ineligible !== null) throw new FamilyPricingError('FAMILY_QUOTE_NOT_ELIGIBLE', ineligible)
  const renewing =
    parsed.coverage.activeFamilyPlan !== null &&
    revisions.some((revision) => revision.draft.benefits.familyProfileCapacity > 0)
  let expiresAt = options.now.getTime() + options.ttlSeconds * 1_000
  if (options.availabilityEndsAt !== null)
    expiresAt = Math.min(expiresAt, Date.parse(InstantSchema.parse(options.availabilityEndsAt)))
  // Uma criança é uma unidade contratada: cada uma conserva identidade e preço próprios.
  // A seleção continua agregada por oferta; só a autoria da cotação expande os componentes.
  const selections = parsed.items.flatMap((item) =>
    byOffer.get(item.offerId)?.draft.schedule.unit === 'additional_profile'
      ? Array.from({ length: item.quantity }, () => ({ offerId: item.offerId, quantity: 1 }))
      : [item],
  )
  const components: Array<FamilyPricingQuote['components'][number]> = []
  const lines: Array<FamilyPricingQuote['snapshot']['lines'][number]> = []
  for (const item of selections) {
    const revision = byOffer.get(item.offerId)
    if (!revision)
      throw new FamilyPricingError('FAMILY_PRICE_UNAVAILABLE', 'Oferta sem revisão de preço.')
    const draft = revision.draft
    if (draft.provenance.kind !== 'source')
      throw new FamilyPricingError('FAMILY_PRICE_UNAVAILABLE', 'Simulação não é cotável.')
    const calculated = calculateSchedulePrice(draft.schedule, {
      qualifyingQuantity: item.quantity,
      billableQuantity: item.quantity,
      asOf: quotedAt,
    })
    if (calculated.grossCents <= 0)
      throw new FamilyPricingError('FAMILY_PRICE_UNAVAILABLE', 'Oferta sem preço cobrável.')
    if (draft.schedule.validThrough !== null)
      expiresAt = Math.min(expiresAt, Date.parse(draft.schedule.validThrough))
    // Criança extra numa base vigente: termina com a base e paga só os dias que faltam do
    // período cheio de referência. O preço cheio fica como bruto; a diferença, como desconto.
    const planBase = parsed.coverage.activeFamilyPlan?.base ?? null
    // Renovação do plano de 12 meses (a elegibilidade já conferiu a janela): a base nova começa no
    // fim da vigente; as extras do carrinho entram no período novo, sem proporcionalidade.
    const renewal = renewing && planBase ? familyAnnualRenewal(planBase, options.now) : null
    const renewsLicense =
      draft.benefits.familyProfileCapacity > 0 && planBase && renewal?.state === 'open'
        ? {
            licenseId: planBase.licenseId,
            licenseVersion: planBase.licenseVersion,
            startsAt: renewal.startsAt,
            endsAt: renewal.endsAt,
          }
        : null
    if (renewsLicense) expiresAt = Math.min(expiresAt, Date.parse(renewsLicense.startsAt))
    const coTerm =
      draft.schedule.unit === 'additional_profile' && planBase && !renewing
        ? {
            licenseId: planBase.licenseId,
            licenseVersion: planBase.licenseVersion,
            proration: prorateByRemainingDays({
              referenceCents: calculated.grossCents,
              referenceStart: planBase.periodStart,
              referenceEnd: planBase.periodEnd,
              componentStart: quotedAt,
            }),
          }
        : null
    if (planBase && coTerm) {
      if (coTerm.proration.chargedCents <= 0)
        throw new FamilyPricingError(
          'FAMILY_QUOTE_NOT_ELIGIBLE',
          'O período do plano atual já terminou; renove o plano antes de incluir uma criança.',
        )
      expiresAt = Math.min(expiresAt, Date.parse(planBase.periodEnd))
    }
    const netCents = coTerm?.proration.chargedCents ?? calculated.grossCents
    const componentId = options.newId()
    components.push({
      componentId,
      priceRevisionId: revision.id,
      productId: revision.productId,
      offerId: revision.offerId,
      offerRevision: revision.revision,
      priceSourceSha256: draft.provenance.sourceSha256,
      description: revision.description,
      unit: draft.schedule.unit,
      quantity: item.quantity,
      ...(coTerm ? { coTerm } : {}),
      ...(renewsLicense ? { renewsLicense } : {}),
      pricingMode: draft.pricingMode,
      billingIntervalMonths: draft.billingIntervalMonths,
      accessPolicy: draft.accessPolicy,
      autoRenew: draft.pricingMode === 'subscription',
      benefits: draft.benefits,
      ...(draft.library
        ? { libraryBinding: { libraryId: draft.library.libraryId, slug: draft.library.slug } }
        : {}),
      terms: revision.terms,
      renewal:
        draft.pricingMode === 'subscription'
          ? {
              kind: 'automatic_cycle',
              intervalMonths: 1,
              terms: revision.terms,
              priceIncreaseNoticeDays: FAMILY_PRICE_INCREASE_NOTICE_DAYS,
            }
          : { kind: 'none' },
      guaranteeDays: revision.guaranteeDays,
      paymentMethods: draft.pricingMode === 'subscription' ? ['card'] : ['pix', 'card'],
      installmentsMax: 1,
    })
    lines.push({
      componentId,
      priceScheduleId: draft.schedule.id,
      priceScheduleVersion: draft.schedule.version,
      qualifyingQuantity: item.quantity,
      billableQuantity: item.quantity,
      quantityBasis: { kind: 'purchase_selection', operationId: parsed.quoteId },
      blocks: calculated.blocks,
      grossCents: calculated.grossCents,
      discountCents: calculated.grossCents - netCents,
      netCents,
      creditAppliedCents: 0,
      newMoneyCents: netCents,
    })
  }
  const total = lines.reduce((sum, line) => sum + BigInt(line.netCents), 0n)
  if (total > BigInt(Number.MAX_SAFE_INTEGER))
    throw new FamilyPricingError('FAMILY_PRICE_UNAVAILABLE', 'Cotação acima do limite monetário.')
  return FamilyPricingQuoteSchema.parse({
    checkoutContextId: parsed.checkoutContextId,
    eligibility: { policyVersion: FAMILY_QUOTE_ELIGIBILITY_POLICY, coverage: parsed.coverage },
    snapshot: {
      id: parsed.quoteId,
      quotedAt,
      expiresAt: new Date(expiresAt).toISOString(),
      currency: 'BRL',
      lines,
      saleTotalCents: Number(total),
      appliedCreditCents: 0,
      newMoneyChargedCents: Number(total),
      acceptedTermsVersion: checkoutTermsVersion,
    },
    components,
  })
}

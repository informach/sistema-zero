import { createHash } from 'node:crypto'
import {
  applyCourseCreditToBase,
  benefitDelivery,
  fundingGroups,
} from '@sistemazero/core/commerce/family-order'
import {
  type FamilyPricingQuote,
  familyCourseCreditCoversFirstMonth,
  familyCourseCreditFitsBase,
  type PricingQuoteSnapshot,
  PricingQuoteSnapshotSchema,
  type PurchasedOfferComponent,
  type PurchasedOfferSnapshotV2,
  PurchasedOfferSnapshotV2Schema,
} from '@sistemazero/core/family-commerce'
import { FamilyOrderValidationError } from './ports'
import { snapshotSha256 } from './snapshot'

export const FAMILY_REFUND_POLICY = 'family-refund-v1'
export const FAMILY_ALLOCATION_POLICY = 'family-profile-allocation-v1'
export const FAMILY_FULFILLMENT_POLICY = 'family-purchase-fulfillment-v1'

/** UUID (formato v4) estável das partes: o retry encontra os mesmos ids. */
export function stableUuid(...parts: readonly string[]): string {
  const hex = createHash('sha256')
    .update(JSON.stringify(['funnel-order', ...parts]))
    .digest('hex')
  const variant = ((Number.parseInt(hex[16] ?? '0', 16) & 0x3) | 0x8).toString(16)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

export type ComponentAcceptance = Readonly<{
  componentId: string
  termsVersion: string
  termsSha256: string
  acceptedAt: string
}>

export type BuiltOrder = Readonly<{
  snapshot: PurchasedOfferSnapshotV2
  sha256: string
  /** Componentes financiados por cobrança única (avulsos), onde o crédito pode entrar. */
  oneTimeComponentIds: readonly string[]
}>

/**
 * Snapshot V2 do pedido a partir da cotação reservada no Catalog (preço, termos, benefícios) e do
 * aceite de cada componente. Ingresso de oficina (P1-16) entra com a própria linha. O crédito é
 * financiamento: não muda o preço cotado.
 */
/**
 * Renovação do plano de 12 meses com novo aceite (proposta Família): a base renova a licença
 * vigente a partir do fim dela; as crianças extras do mesmo carrinho entram no mesmo período novo.
 * Fora disso a licença começa quando o financiamento é confirmado.
 */
function acquisitionOf(
  item: FamilyPricingQuote['components'][number],
  plan: FamilyPricingQuote['components'][number] | undefined,
): PurchasedOfferComponent['acquisition'] {
  if (item.renewsLicense)
    return {
      kind: 'renew_license',
      targetLicenseId: item.renewsLicense.licenseId,
      expectedLicenseVersion: item.renewsLicense.licenseVersion,
      acquiredStartsAt: item.renewsLicense.startsAt,
      acquiredEndsAt: item.renewsLicense.endsAt,
    }
  if (item.benefits.additionalProfileCapacity > 0 && !item.coTerm && plan?.renewsLicense)
    return {
      kind: 'scheduled_license',
      startsAt: plan.renewsLicense.startsAt,
      endsAt: plan.renewsLicense.endsAt,
    }
  return { kind: 'new_license', startsOn: 'financing_confirmed' }
}

export function buildFamilyOrder(
  input: Readonly<{
    orderId: string
    accountId: string
    /** Só os componentes e o retrato da cotação (o ingresso de oficina monta o seu sem o Catalog). */
    quote: Pick<FamilyPricingQuote, 'components' | 'snapshot'>
    acceptances: readonly ComponentAcceptance[]
    libraryIds: Readonly<Record<string, string | null>>
    workshops: readonly Readonly<{
      component: PurchasedOfferComponent
      line: PricingQuoteSnapshot['lines'][number]
    }>[]
    /** Crédito do curso avulso já conferido no servidor: só a base o recebe. */
    courseCredit: Readonly<{ baseComponentId: string; creditCents: number }> | null
    acceptedAt: string
  }>,
): BuiltOrder {
  const quote = input.quote
  const acceptances = new Map(input.acceptances.map((item) => [item.componentId, item]))
  const plan = quote.components.find((component) => component.benefits.familyProfileCapacity > 0)
  const lines = new Map(quote.snapshot.lines.map((line) => [line.componentId, line]))
  const agreementRef = stableUuid(input.orderId, 'billing-agreement')
  // Proposta Família, "base R$ 0": o crédito do curso que cobre a primeira mensalidade inteira
  // financia um período de um mês, sem acordo recorrente nem captura fictícia. As extras do mesmo
  // carrinho acompanham a base (mesmo mês) e são cobradas à parte. Continuar depois é uma nova
  // contratação da mensalidade, com cartão e aceite da recorrência.
  const zeroMonth = (() => {
    const credit = input.courseCredit
    const base = credit
      ? quote.components.find((item) => item.componentId === credit.baseComponentId)
      : undefined
    const line = base ? lines.get(base.componentId) : undefined
    if (!credit || !base || !line || base.pricingMode !== 'subscription') return null
    return familyCourseCreditCoversFirstMonth(credit.creditCents, {
      netCents: line.netCents,
      recurring: true,
    })
      ? { months: base.billingIntervalMonths ?? 1 }
      : null
  })()
  const components: PurchasedOfferComponent[] = quote.components.map((item) => {
    if (
      item.unit === 'additional_profile' &&
      (item.quantity !== 1 || item.benefits.additionalProfileCapacity !== 1)
    )
      throw new FamilyOrderValidationError(
        'Cada criança extra exige um componente individual; solicite uma nova cotação.',
      )
    const line = lines.get(item.componentId)
    const accepted = acceptances.get(item.componentId)
    if (!line) throw new FamilyOrderValidationError('Componente sem linha cotada.')
    if (
      !accepted ||
      accepted.termsVersion !== item.terms.version ||
      accepted.termsSha256 !== item.terms.sha256
    )
      throw new FamilyOrderValidationError(
        `Aceite dos termos ausente ou diferente para "${item.description}".`,
      )
    // A base do mês sem cobrança e as extras que a acompanham ficam fora da recorrência.
    const inZeroMonth =
      zeroMonth !== null &&
      !item.coTerm &&
      (item.componentId === input.courseCredit?.baseComponentId ||
        item.benefits.additionalProfileCapacity > 0)
    const recurring = item.pricingMode === 'subscription' && !inZeroMonth
    if (
      item.libraryBinding &&
      input.libraryIds[item.libraryBinding.slug] !== item.libraryBinding.libraryId
    )
      throw new FamilyOrderValidationError(
        'A biblioteca resolvida difere do destino congelado na cotação.',
      )
    let delivery: PurchasedOfferComponent['delivery']
    try {
      delivery = benefitDelivery({
        benefits: item.benefits,
        quantity: item.quantity,
        libraryId: item.benefits.library ? (input.libraryIds[item.benefits.library] ?? null) : null,
        parentComponentId:
          item.benefits.additionalProfileCapacity > 0 && !item.coTerm
            ? (plan?.componentId ?? null)
            : null,
        existingLicense: item.coTerm
          ? { licenseId: item.coTerm.licenseId, licenseVersion: item.coTerm.licenseVersion }
          : null,
      })
    } catch (error) {
      throw new FamilyOrderValidationError(
        error instanceof Error ? error.message : 'Componente sem entrega.',
      )
    }
    return {
      id: item.componentId,
      description: item.description,
      grossCents: line.grossCents,
      discountCents: line.discountCents,
      netCents: line.netCents,
      sourceOffer: {
        productId: item.productId,
        offerId: item.offerId,
        offerRevision: item.offerRevision,
        termsVersion: item.terms.version,
        termsSha256: item.terms.sha256,
        acceptanceRecordRef: stableUuid(input.orderId, 'acceptance', item.componentId),
        acceptedAt: accepted.acceptedAt,
      },
      delivery,
      acquisition: acquisitionOf(item, plan),
      // Criança extra numa base vigente: cobrança única proporcional e o mesmo término da base.
      // Na renovação ela passa a acompanhar a base (fluxo do Payments), sem acordo próprio.
      duration: item.coTerm
        ? {
            kind: 'co_termed',
            parentComponentId: item.coTerm.licenseId,
            parentContractVersion: item.coTerm.licenseVersion,
            endsAt: item.coTerm.proration.referenceEnd,
          }
        : inZeroMonth && zeroMonth
          ? { kind: 'calendar_months', months: zeroMonth.months }
          : item.accessPolicy.mode === 'billing_cycle'
            ? { kind: 'billing_cycle', intervalMonths: item.billingIntervalMonths ?? 1 }
            : { kind: 'calendar_months', months: item.accessPolicy.months },
      occurrencePriceAllocations: [],
      billingAgreementRef: recurring && !item.coTerm ? agreementRef : null,
      autoRenew: item.coTerm || inZeroMonth ? false : item.autoRenew,
      guaranteeDays: item.guaranteeDays,
      refundPolicyVersion: FAMILY_REFUND_POLICY,
      profileAllocationPolicyVersion: FAMILY_ALLOCATION_POLICY,
      fulfillmentPolicyVersion: FAMILY_FULFILLMENT_POLICY,
    }
  })
  for (const workshop of input.workshops) components.push(workshop.component)
  // Sem valor não há financiamento a confirmar: o componente ficaria aberto para sempre.
  if (components.some((item) => item.netCents === 0))
    throw new FamilyOrderValidationError('Componente sem valor a financiar não entra no pedido.')
  const groups = fundingGroups(components)
  const oneTime = new Set(groups.oneTime.map((item) => item.componentId))
  const allLines = [...quote.snapshot.lines, ...input.workshops.map((item) => item.line)]
  const total = allLines.reduce((sum, line) => sum + line.netCents, 0)
  const priced = PricingQuoteSnapshotSchema.parse({
    ...quote.snapshot,
    lines: allLines,
    saleTotalCents: total,
    appliedCreditCents: 0,
    newMoneyChargedCents: total,
  })
  let funded: PricingQuoteSnapshot = priced
  try {
    // Na base mensal o crédito zera o primeiro mês ou reduz só a 1ª cobrança, que não fica abaixo
    // do mínimo do cartão.
    const credit = input.courseCredit
    if (credit) {
      const line = priced.lines.find((item) => item.componentId === credit.baseComponentId)
      const recurring =
        zeroMonth !== null ||
        quote.components.find((item) => item.componentId === credit.baseComponentId)
          ?.pricingMode === 'subscription'
      if (
        line &&
        !familyCourseCreditFitsBase(credit.creditCents, { netCents: line.netCents, recurring })
      )
        throw new Error(
          recurring
            ? 'O crédito do curso passa do que a primeira mensalidade comporta.'
            : 'O crédito do curso passa do valor da base.',
        )
    }
    if (input.courseCredit)
      funded = applyCourseCreditToBase(
        priced,
        input.courseCredit.baseComponentId,
        input.courseCredit.creditCents,
      )
  } catch (error) {
    throw new FamilyOrderValidationError(
      error instanceof Error ? error.message : 'Crédito não aplicável.',
    )
  }
  const recurringCount = components.filter((item) => item.duration.kind === 'billing_cycle').length
  const parsed = PurchasedOfferSnapshotV2Schema.safeParse({
    version: 2,
    pricingQuoteSnapshot: funded,
    orderId: input.orderId,
    checkoutOfferRef: null,
    pricingMode:
      recurringCount === 0
        ? 'one_time'
        : recurringCount === components.length
          ? 'subscription'
          : 'mixed',
    currency: 'BRL',
    listPriceCents: components.reduce((sum, item) => sum + item.grossCents, 0),
    discountCents: components.reduce((sum, item) => sum + item.discountCents, 0),
    saleTotalCents: funded.saleTotalCents,
    appliedCreditCents: funded.appliedCreditCents,
    newMoneyChargedCents: funded.newMoneyChargedCents,
    components,
    termsVersion: funded.acceptedTermsVersion,
    acceptedAt: input.acceptedAt,
    buyerRecordRef: input.accountId,
    fiscalRecipientRecordRef: input.accountId,
  })
  if (!parsed.success)
    throw new FamilyOrderValidationError(
      parsed.error.issues[0]?.message ?? 'Pedido inconsistente com a cotação.',
    )
  return {
    snapshot: parsed.data,
    sha256: snapshotSha256(parsed.data),
    oneTimeComponentIds: [...oneTime],
  }
}

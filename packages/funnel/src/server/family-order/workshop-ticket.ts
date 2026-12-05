import { createHash } from 'node:crypto'
import type {
  FamilyPricingQuote,
  PricingQuoteSnapshot,
  PurchasedOfferComponent,
} from '@sistemazero/core/family-commerce'
import {
  LIVE_TICKET_TERMS_VERSION,
  type LiveSeatHoldView,
  liveTicketPrice,
  liveTicketTermsText,
} from '@sistemazero/core/live'
import {
  FAMILY_ALLOCATION_POLICY,
  FAMILY_FULFILLMENT_POLICY,
  FAMILY_REFUND_POLICY,
  stableUuid,
} from './build-order'
import { FamilyOrderConflictError } from './ports'

/** O produto "ingresso de oficina oficial do Sistema Zero" (estável, não vem do Catalog). */
export const OFFICIAL_WORKSHOP_PRODUCT_ID = stableUuid('sistemazero', 'official-workshop-ticket')
/** Sete dias de arrependimento da compra à distância (CDC art. 49), como as outras compras. */
export const OFFICIAL_WORKSHOP_GUARANTEE_DAYS = 7

/** O texto do ingresso e o hash que a família aceita (o pedido confere de novo). */
export function workshopTicketTerms(hold: LiveSeatHoldView) {
  if (hold.occurrencePriceCents === null)
    throw new FamilyOrderConflictError('Esta turma não está à venda.')
  const text = liveTicketTermsText({
    title: hold.title,
    occurrences: hold.occurrences.length,
    occurrencePriceCents: hold.occurrencePriceCents,
  })
  return {
    version: LIVE_TICKET_TERMS_VERSION,
    sha256: createHash('sha256').update(text).digest('hex'),
    text,
  }
}

/**
 * O ingresso montado a partir da RESERVA do Members (proposta Família, Etapa 4): um componente de
 * todos os encontros da turma, com o rateio por encontro, a vaga reservada em cada participação e
 * os prazos do acesso local; a linha da cotação; e a cotação só do ingresso, sem o Catalog (a
 * oferta oficial é da turma). O preço e os encontros vêm do servidor, nunca do corpo.
 */
export function buildWorkshopTicket(input: {
  hold: LiveSeatHoldView
  orderId: string
  operationId: string
  acceptedAt: string
}): {
  component: PurchasedOfferComponent
  line: PricingQuoteSnapshot['lines'][number]
  quote: Pick<FamilyPricingQuote, 'components' | 'snapshot'>
} {
  const { hold } = input
  if (!hold.current || hold.status !== 'held' || !hold.expiresAt)
    throw new FamilyOrderConflictError(
      'A vaga reservada venceu ou mudou. Volte à oficina para reservar de novo.',
    )
  if (Date.parse(hold.expiresAt) <= Date.parse(input.acceptedAt))
    throw new FamilyOrderConflictError(
      'A vaga reservada venceu. Volte à oficina para reservar de novo.',
    )
  if (hold.occurrencePriceCents === null)
    throw new FamilyOrderConflictError('Esta turma não está à venda.')
  const terms = workshopTicketTerms(hold)
  const price = liveTicketPrice(
    { occurrencePriceCents: hold.occurrencePriceCents },
    hold.occurrences,
    input.acceptedAt,
    hold.timeZone,
  )
  const count = hold.occurrences.length
  const componentId = stableUuid(input.orderId, 'workshop', hold.holdId)
  const component: PurchasedOfferComponent = {
    id: componentId,
    description: `Ingresso da oficina ${hold.title}`.slice(0, 500),
    grossCents: price.totalCents,
    discountCents: 0,
    netCents: price.totalCents,
    sourceOffer: {
      productId: OFFICIAL_WORKSHOP_PRODUCT_ID,
      offerId: hold.cohortId,
      offerRevision: 1,
      termsVersion: terms.version,
      termsSha256: terms.sha256,
      acceptanceRecordRef: stableUuid(input.orderId, 'acceptance', componentId),
      acceptedAt: input.acceptedAt,
    },
    delivery: {
      kind: 'resource_access',
      resources: hold.occurrences.map((occurrence) => ({
        kind: 'official_workshop_participation' as const,
        occurrenceId: occurrence.occurrenceId,
        participantId: hold.holdId,
      })),
      actions: ['start', 'continue', 'edit', 'execute', 'read', 'export'],
      profileCapacity: 1,
    },
    acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
    duration: {
      kind: 'workshop_occurrences',
      offeringId: hold.cohortId,
      occurrenceIds: hold.occurrences.map((occurrence) => occurrence.occurrenceId),
      preparationStartsAt: price.preparationStartsAt,
      continuationEndsAt: price.continuationEndsAt,
      exportEndsAt: price.exportEndsAt,
    },
    occurrencePriceAllocations: price.allocations,
    billingAgreementRef: null,
    autoRenew: false,
    guaranteeDays: OFFICIAL_WORKSHOP_GUARANTEE_DAYS,
    refundPolicyVersion: FAMILY_REFUND_POLICY,
    profileAllocationPolicyVersion: FAMILY_ALLOCATION_POLICY,
    fulfillmentPolicyVersion: FAMILY_FULFILLMENT_POLICY,
  }
  const line: PricingQuoteSnapshot['lines'][number] = {
    componentId,
    priceScheduleId: stableUuid(
      'official-workshop-price',
      hold.cohortId,
      String(hold.occurrencePriceCents),
    ),
    priceScheduleVersion: 1,
    qualifyingQuantity: count,
    billableQuantity: count,
    quantityBasis: { kind: 'purchase_selection', operationId: input.operationId },
    blocks: [
      {
        from: 1,
        through: count,
        quantity: count,
        unitPriceCents: hold.occurrencePriceCents,
        subtotalCents: price.totalCents,
      },
    ],
    grossCents: price.totalCents,
    discountCents: 0,
    netCents: price.totalCents,
    creditAppliedCents: 0,
    newMoneyCents: price.totalCents,
  }
  return {
    component,
    line,
    // Sem componente do Catalog: o `buildFamilyOrder` acrescenta a linha do ingresso.
    quote: {
      components: [],
      snapshot: {
        id: stableUuid(input.operationId, 'workshop-quote'),
        quotedAt: input.acceptedAt,
        expiresAt: hold.expiresAt,
        currency: 'BRL',
        lines: [],
        saleTotalCents: 0,
        appliedCreditCents: 0,
        newMoneyChargedCents: 0,
        acceptedTermsVersion: terms.version,
      },
    },
  }
}

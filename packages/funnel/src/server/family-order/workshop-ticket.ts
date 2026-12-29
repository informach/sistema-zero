import { createHash } from 'node:crypto'
import type {
  FamilyPricingQuote,
  PricingQuoteSnapshot,
  PurchasedOfferComponent,
} from '@sistemazero/core/family-commerce'
import {
  LIVE_GROUP_TERMS_VERSION,
  LIVE_TICKET_TERMS_VERSION,
  type LiveGroupHoldView,
  type LiveSeatHoldView,
  liveGroupTermsText,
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
/** A turma exclusiva da oficina oficial (a turma inteira para um grupo). */
export const OFFICIAL_WORKSHOP_GROUP_PRODUCT_ID = stableUuid(
  'sistemazero',
  'official-workshop-group',
)
/** Sete dias de arrependimento da compra à distância (CDC art. 49), como as outras compras. */
export const OFFICIAL_WORKSHOP_GUARANTEE_DAYS = 7

type Terms = { version: string; sha256: string; text: string }
const termsOf = (version: string, text: string): Terms => ({
  version,
  sha256: createHash('sha256').update(text).digest('hex'),
  text,
})

/** O texto do ingresso e o hash que a família aceita (o pedido confere de novo). */
export function workshopTicketTerms(hold: LiveSeatHoldView): Terms {
  if (hold.occurrencePriceCents === null)
    throw new FamilyOrderConflictError('Esta turma não está à venda.')
  return termsOf(
    LIVE_TICKET_TERMS_VERSION,
    liveTicketTermsText({
      title: hold.title,
      occurrences: hold.occurrences.length,
      occurrencePriceCents: hold.occurrencePriceCents,
      formation: hold.formation ? { ...hold.formation, timeZone: hold.timeZone } : null,
    }),
  )
}

/** O texto da turma exclusiva e o hash que quem compra aceita. */
export function workshopGroupTerms(hold: LiveGroupHoldView): Terms {
  if (hold.groupOccurrencePriceCents === null)
    throw new FamilyOrderConflictError('Esta turma não é vendida inteira.')
  return termsOf(
    LIVE_GROUP_TERMS_VERSION,
    liveGroupTermsText({
      title: hold.title,
      occurrences: hold.occurrences.length,
      capacity: hold.capacity,
      groupOccurrencePriceCents: hold.groupOccurrencePriceCents,
    }),
  )
}

type Ticket = {
  component: PurchasedOfferComponent
  line: PricingQuoteSnapshot['lines'][number]
  quote: Pick<FamilyPricingQuote, 'components' | 'snapshot'>
}
type Resources = Extract<
  PurchasedOfferComponent['delivery'],
  { kind: 'resource_access' }
>['resources']

/**
 * O componente, a linha e a cotação só da oficina (sem o Catalog: a oferta oficial é da turma). O
 * preço e os encontros vêm da reserva do Members, nunca do corpo; o rateio e os prazos, do Core.
 */
function buildTicket(input: {
  orderId: string
  operationId: string
  acceptedAt: string
  reservationId: string
  cohortId: string
  description: string
  productId: string
  timeZone: string
  expiresAt: string
  unitPriceCents: number
  occurrences: LiveSeatHoldView['occurrences']
  resources: Resources
  profileCapacity: number
  terms: Terms
}): Ticket {
  if (Date.parse(input.expiresAt) <= Date.parse(input.acceptedAt))
    throw new FamilyOrderConflictError('A reserva venceu. Volte à oficina para reservar de novo.')
  const price = liveTicketPrice(
    { occurrencePriceCents: input.unitPriceCents },
    input.occurrences,
    input.acceptedAt,
    input.timeZone,
  )
  const count = input.occurrences.length
  const componentId = stableUuid(input.orderId, 'workshop', input.reservationId)
  const component: PurchasedOfferComponent = {
    id: componentId,
    description: input.description.slice(0, 500),
    grossCents: price.totalCents,
    discountCents: 0,
    netCents: price.totalCents,
    sourceOffer: {
      productId: input.productId,
      offerId: input.cohortId,
      offerRevision: 1,
      termsVersion: input.terms.version,
      termsSha256: input.terms.sha256,
      acceptanceRecordRef: stableUuid(input.orderId, 'acceptance', componentId),
      acceptedAt: input.acceptedAt,
    },
    delivery: {
      kind: 'resource_access',
      resources: input.resources,
      actions: ['start', 'continue', 'edit', 'execute', 'read', 'export'],
      profileCapacity: input.profileCapacity,
    },
    acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
    duration: {
      kind: 'workshop_occurrences',
      offeringId: input.cohortId,
      occurrenceIds: input.occurrences.map((occurrence) => occurrence.occurrenceId),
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
    priceScheduleId: stableUuid(input.productId, input.cohortId, String(input.unitPriceCents)),
    priceScheduleVersion: 1,
    qualifyingQuantity: count,
    billableQuantity: count,
    quantityBasis: { kind: 'purchase_selection', operationId: input.operationId },
    blocks: [
      {
        from: 1,
        through: count,
        quantity: count,
        unitPriceCents: input.unitPriceCents,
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
    // Sem componente do Catalog: o `buildFamilyOrder` acrescenta a linha da oficina.
    quote: {
      components: [],
      snapshot: {
        id: stableUuid(input.operationId, 'workshop-quote'),
        quotedAt: input.acceptedAt,
        expiresAt: input.expiresAt,
        currency: 'BRL',
        lines: [],
        saleTotalCents: 0,
        appliedCreditCents: 0,
        newMoneyChargedCents: 0,
        acceptedTermsVersion: input.terms.version,
      },
    },
  }
}

/**
 * O ingresso montado a partir da RESERVA da vaga (proposta Família, Etapa 4): todos os encontros
 * da turma, com o rateio por encontro, a vaga reservada em cada participação e os prazos do acesso
 * local.
 */
export function buildWorkshopTicket(input: {
  hold: LiveSeatHoldView
  orderId: string
  operationId: string
  acceptedAt: string
}): Ticket {
  const { hold } = input
  if (!hold.current || hold.status !== 'held' || !hold.expiresAt)
    throw new FamilyOrderConflictError(
      'A vaga reservada venceu ou mudou. Volte à oficina para reservar de novo.',
    )
  if (hold.occurrencePriceCents === null)
    throw new FamilyOrderConflictError('Esta turma não está à venda.')
  if (Date.parse(hold.expiresAt) <= Date.parse(input.acceptedAt))
    throw new FamilyOrderConflictError(
      'A vaga reservada venceu. Volte à oficina para reservar de novo.',
    )
  return buildTicket({
    orderId: input.orderId,
    operationId: input.operationId,
    acceptedAt: input.acceptedAt,
    reservationId: hold.holdId,
    cohortId: hold.cohortId,
    description: `Ingresso da oficina ${hold.title}`,
    productId: OFFICIAL_WORKSHOP_PRODUCT_ID,
    timeZone: hold.timeZone,
    expiresAt: hold.expiresAt,
    unitPriceCents: hold.occurrencePriceCents,
    occurrences: hold.occurrences,
    resources: hold.occurrences.map((occurrence) => ({
      kind: 'official_workshop_participation' as const,
      occurrenceId: occurrence.occurrenceId,
      participantId: hold.holdId,
    })),
    profileCapacity: 1,
    terms: workshopTicketTerms(hold),
  })
}

/**
 * A turma exclusiva montada a partir da RESERVA do grupo (decisão preservada 9): a turma inteira,
 * com o preço do grupo por encontro, um recurso de grupo e a capacidade da turma. As vagas nascem
 * depois, dos convites aceitos.
 */
export function buildWorkshopGroupTicket(input: {
  hold: LiveGroupHoldView
  orderId: string
  operationId: string
  acceptedAt: string
}): Ticket {
  const { hold } = input
  if (!hold.current || hold.status !== 'held')
    throw new FamilyOrderConflictError(
      'A turma reservada venceu ou mudou. Volte à oficina para reservar de novo.',
    )
  if (hold.groupOccurrencePriceCents === null)
    throw new FamilyOrderConflictError('Esta turma não é vendida inteira.')
  return buildTicket({
    orderId: input.orderId,
    operationId: input.operationId,
    acceptedAt: input.acceptedAt,
    reservationId: hold.groupBookingId,
    cohortId: hold.cohortId,
    description: `Turma exclusiva da oficina ${hold.title}`,
    productId: OFFICIAL_WORKSHOP_GROUP_PRODUCT_ID,
    timeZone: hold.timeZone,
    expiresAt: hold.expiresAt,
    unitPriceCents: hold.groupOccurrencePriceCents,
    occurrences: hold.occurrences,
    resources: [
      {
        kind: 'official_workshop_group',
        groupBookingId: hold.groupBookingId,
        offeringId: hold.cohortId,
      },
    ],
    profileCapacity: hold.capacity,
    terms: workshopGroupTerms(hold),
  })
}

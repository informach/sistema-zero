import { randomUUID } from 'node:crypto'
import type {
  ComponentFulfillmentCommand,
  ComponentFulfillmentReceipt,
  CreditApplicationReceipt,
  ProfileSelectionCommand,
  ReserveCreditCommand,
} from '@sistemazero/core/commerce/family-order'
import {
  FAMILY_PRICE_INCREASE_NOTICE_DAYS,
  FAMILY_QUOTE_ELIGIBILITY_POLICY,
  type FamilyPricingQuote,
  FamilyPricingQuoteSchema,
  type PricingQuoteSnapshot,
  type PurchasedOfferComponent,
  PurchasedOfferComponentSchema,
} from '@sistemazero/core/family-commerce'
import type {
  ChargeResult,
  CreditsPort,
  FamilyAuthority,
  LibraryDirectory,
  MembersDelivery,
  PaymentsPort,
  WorkshopQuotes,
} from '../../src/server/family-order/ports'

export const QUOTED_AT = '2026-12-01T12:00:00.000Z'
const terms = (name: string) => ({
  version: `${name}-v1`,
  sha256: Buffer.from(name.padEnd(32, '.')).toString('hex').slice(0, 64).padEnd(64, '0'),
  documentUrl: `https://termos.example.invalid/${name}`,
})
const benefitsBase = {
  familyProfileCapacity: 0,
  libraryProfileCapacity: 0,
  additionalProfileCapacity: 0,
  journey: false,
  globalCommunity: false,
  freeTools: false,
  game: false,
  library: null,
  includesNewLibraryPublications: false,
} as const

type Item = Readonly<{
  description: string
  cents: number
  unit: FamilyPricingQuote['components'][number]['unit']
  benefits: FamilyPricingQuote['components'][number]['benefits']
  monthly: boolean
  months?: 12
  terms: ReturnType<typeof terms>
}>

export const MONTHLY_PLAN: Item = {
  description: 'Família completa mensal',
  cents: 9700,
  unit: 'family_contract',
  benefits: {
    ...benefitsBase,
    familyProfileCapacity: 2,
    journey: true,
    freeTools: true,
    game: true,
    globalCommunity: true,
  },
  monthly: true,
  terms: terms('familia-completa'),
}
export const ANNUAL_LIBRARY: Item = {
  description: 'Biblioteca Escolar por 12 meses',
  cents: 19900,
  unit: 'library_family_license',
  benefits: {
    ...benefitsBase,
    libraryProfileCapacity: 2,
    library: 'school',
    includesNewLibraryPublications: true,
  },
  monthly: false,
  months: 12,
  terms: terms('biblioteca-escolar'),
}
export const MONTHLY_EXTRA: Item = {
  description: 'Perfil extra mensal',
  cents: 3990,
  unit: 'additional_profile',
  benefits: { ...benefitsBase, additionalProfileCapacity: 1 },
  monthly: true,
  terms: terms('perfil-extra'),
}

/** Cotação reservada como o Catalog (P1-04) a devolve, validada pelo schema do Core. */
export function familyQuote(items: readonly Item[]): FamilyPricingQuote {
  const components = items.map((item) => ({ ...item, componentId: randomUUID() }))
  const lines: PricingQuoteSnapshot['lines'] = components.map((item) => ({
    componentId: item.componentId,
    priceScheduleId: randomUUID(),
    priceScheduleVersion: 1,
    qualifyingQuantity: 1,
    billableQuantity: 1,
    quantityBasis: { kind: 'purchase_selection', operationId: randomUUID() },
    blocks: [
      { from: 1, through: 1, quantity: 1, unitPriceCents: item.cents, subtotalCents: item.cents },
    ],
    grossCents: item.cents,
    discountCents: 0,
    netCents: item.cents,
    creditAppliedCents: 0,
    newMoneyCents: item.cents,
  }))
  const total = items.reduce((sum, item) => sum + item.cents, 0)
  return FamilyPricingQuoteSchema.parse({
    checkoutContextId: randomUUID(),
    snapshot: {
      id: randomUUID(),
      quotedAt: QUOTED_AT,
      expiresAt: '2026-12-01T13:00:00.000Z',
      currency: 'BRL',
      lines,
      saleTotalCents: total,
      appliedCreditCents: 0,
      newMoneyChargedCents: total,
      acceptedTermsVersion: 'termos-gerais-v1',
    },
    eligibility: {
      policyVersion: FAMILY_QUOTE_ELIGIBILITY_POLICY,
      coverage: {
        asOf: QUOTED_AT,
        activeFamilyPlan: null,
        admittedProfiles: 0,
        gameCoveredProfiles: 0,
        freeToolsCoveredProfiles: 0,
        libraries: [],
      },
    },
    components: components.map((item) => ({
      componentId: item.componentId,
      priceRevisionId: randomUUID(),
      productId: randomUUID(),
      offerId: randomUUID(),
      offerRevision: 2,
      priceSourceSha256: 'e'.repeat(64),
      description: item.description,
      unit: item.unit,
      benefits: item.benefits,
      quantity: 1,
      pricingMode: item.monthly ? 'subscription' : 'one_time',
      billingIntervalMonths: item.monthly ? 1 : null,
      accessPolicy: item.monthly
        ? { mode: 'billing_cycle' }
        : { mode: 'fixed', months: item.months },
      autoRenew: item.monthly,
      terms: item.terms,
      renewal: item.monthly
        ? {
            kind: 'automatic_cycle',
            intervalMonths: 1,
            terms: item.terms,
            priceIncreaseNoticeDays: FAMILY_PRICE_INCREASE_NOTICE_DAYS,
          }
        : { kind: 'none' },
      guaranteeDays: 7,
      paymentMethods: item.monthly ? ['card'] : ['pix', 'card'],
      installmentsMax: 1,
    })),
  })
}

export function acceptancesFor(quote: FamilyPricingQuote, at = '2026-12-01T12:02:00.000Z') {
  return quote.components.map((component) => ({
    componentId: component.componentId,
    termsVersion: component.terms.version,
    termsSha256: component.terms.sha256,
    acceptedAt: at,
  }))
}

/** Ingresso de oficina como a P1-16 precisará oferecer (dublê rotulado: a P1-16 não existe). */
export function workshopTicket(): Awaited<ReturnType<WorkshopQuotes['priced']>> {
  const occurrence = randomUUID()
  const component: PurchasedOfferComponent = PurchasedOfferComponentSchema.parse({
    id: randomUUID(),
    description: 'Oficina oficial online (ingresso)',
    grossCents: 8990,
    discountCents: 0,
    netCents: 8990,
    sourceOffer: {
      productId: randomUUID(),
      offerId: randomUUID(),
      offerRevision: 1,
      termsVersion: 'oficina-oficial-v1',
      termsSha256: 'f'.repeat(64),
      acceptanceRecordRef: randomUUID(),
      acceptedAt: '2026-12-01T12:02:00.000Z',
    },
    delivery: {
      kind: 'resource_access',
      resources: [{ kind: 'workshop_occurrence', occurrenceId: occurrence }],
      actions: ['start', 'read'],
      profileCapacity: 1,
    },
    acquisition: { kind: 'new_license', startsOn: 'financing_confirmed' },
    duration: {
      kind: 'workshop_occurrences',
      offeringId: randomUUID(),
      occurrenceIds: [occurrence],
      preparationStartsAt: '2026-12-10T12:00:00.000Z',
      continuationEndsAt: '2027-01-09T12:00:00.000Z',
      exportEndsAt: '2027-03-10T12:00:00.000Z',
    },
    occurrencePriceAllocations: [{ occurrenceId: occurrence, netCents: 8990 }],
    billingAgreementRef: null,
    autoRenew: false,
    guaranteeDays: 7,
    refundPolicyVersion: 'refund-v1',
    profileAllocationPolicyVersion: 'allocation-v1',
    fulfillmentPolicyVersion: 'fulfillment-v1',
  })
  return {
    component,
    line: {
      componentId: component.id,
      priceScheduleId: randomUUID(),
      priceScheduleVersion: 1,
      qualifyingQuantity: 1,
      billableQuantity: 1,
      quantityBasis: { kind: 'purchase_selection', operationId: randomUUID() },
      blocks: [{ from: 1, through: 1, quantity: 1, unitPriceCents: 8990, subtotalCents: 8990 }],
      grossCents: 8990,
      discountCents: 0,
      netCents: 8990,
      creditAppliedCents: 0,
      newMoneyCents: 8990,
    },
  }
}

/**
 * Dublês rotulados das etapas ainda abertas: família de quem compra e escolha de perfis (P1-02),
 * biblioteca publicada (P1-10) e ingresso (P1-16). A prova integrada fica pendente delas.
 */
export function pendingStageDoubles(familyId = randomUUID(), libraryId = randomUUID()) {
  const family: FamilyAuthority = {
    buyerFamily: async () => ({ familyId }),
    canSelectProfiles: async (_accountId, id) => id === familyId,
    coverage: async () => ({
      asOf: QUOTED_AT,
      activeFamilyPlan: null,
      admittedProfiles: 0,
      gameCoveredProfiles: 0,
      freeToolsCoveredProfiles: 0,
      libraries: [],
    }),
  }
  const libraries: LibraryDirectory = { publishedLibraryId: async () => libraryId }
  const tickets = new Map<string, ReturnType<typeof workshopTicket>>()
  const workshops: WorkshopQuotes = {
    priced: async ({ workshopRef }) => {
      const ticket = tickets.get(workshopRef) ?? workshopTicket()
      tickets.set(workshopRef, ticket)
      return ticket
    },
  }
  return { family, libraries, workshops, familyId, libraryId }
}

/** Payments simulado só na borda HTTP (as cobranças nunca são reais nos testes). */
export function recordingPayments() {
  const calls: {
    kind: 'one_time' | 'subscription'
    idempotencyKey: string
    amountCents: number
  }[] = []
  const ids = new Map<string, { paymentId: string; subscriptionId: string | null }>()
  const port: PaymentsPort = {
    async createOneTime(input): Promise<ChargeResult> {
      calls.push({
        kind: 'one_time',
        idempotencyKey: input.idempotencyKey,
        amountCents: input.amountCents,
      })
      const known = ids.get(input.idempotencyKey) ?? {
        paymentId: randomUUID(),
        subscriptionId: null,
      }
      ids.set(input.idempotencyKey, known)
      return { state: 'recorded', ...known, paid: false }
    },
    async createSubscription(input): Promise<ChargeResult> {
      calls.push({
        kind: 'subscription',
        idempotencyKey: input.idempotencyKey,
        amountCents: input.amountCents,
      })
      const known = ids.get(input.idempotencyKey) ?? {
        paymentId: randomUUID(),
        subscriptionId: randomUUID(),
      }
      ids.set(input.idempotencyKey, known)
      return { state: 'recorded', ...known, paid: false }
    },
  }
  return { port, calls, ids }
}

/**
 * Dublê do contrato do Payments para crédito (a prova SQL real está em
 * packages/payments/tests/db/credit-applications.test.ts): mesmo comportamento observável.
 */
export function inMemoryCredits(balance: number) {
  const applications = new Map<string, CreditApplicationReceipt['application']>()
  const byOperation = new Map<string, string>()
  let available = balance
  const receipt = (id: string): CreditApplicationReceipt => {
    const application = applications.get(id)
    if (!application) throw new Error('Aplicação de crédito não encontrada.')
    return { application, availableCents: available }
  }
  const port: CreditsPort = {
    async reserve(command: ReserveCreditCommand) {
      const known = byOperation.get(command.operationId)
      if (known) return receipt(known)
      if (available < command.amountCents) throw new Error('Crédito insuficiente para este pedido.')
      available -= command.amountCents
      const id = randomUUID()
      const at = new Date().toISOString()
      applications.set(id, {
        id,
        accountId: command.accountId,
        orderId: command.orderId,
        amountCents: command.amountCents,
        state: 'reserved',
        operationId: command.operationId,
        createdAt: at,
        updatedAt: at,
      })
      byOperation.set(command.operationId, id)
      return receipt(id)
    },
    async apply(id) {
      const current = applications.get(id)
      if (current && current.state === 'reserved')
        applications.set(id, { ...current, state: 'applied', updatedAt: new Date().toISOString() })
      return receipt(id)
    },
    async release(id) {
      const current = applications.get(id)
      if (current && current.state === 'reserved') {
        available += current.amountCents
        applications.set(id, { ...current, state: 'released', updatedAt: new Date().toISOString() })
      }
      return receipt(id)
    },
  }
  return { port, applications, available: () => available }
}

/**
 * Dublê do contrato do módulo de entrega do Members (a prova SQL real, com uma licença por
 * operação, está em packages/members/tests/db/commerce-fulfillment.test.ts). Repete o recibo da
 * mesma operação e pode simular o Members fora do ar.
 */
export function membersDouble() {
  const receipts = new Map<string, ComponentFulfillmentReceipt>()
  const commands: ComponentFulfillmentCommand[] = []
  const selections: ProfileSelectionCommand[] = []
  let down = false
  const port: MembersDelivery = {
    async fulfill(command) {
      if (down) throw new Error('Members indisponível.')
      commands.push(command)
      const known = receipts.get(command.operationId)
      if (known) return known
      const receipt: ComponentFulfillmentReceipt =
        command.component.duration.kind === 'workshop_occurrences'
          ? {
              status: 'awaiting_dependency',
              operationId: command.operationId,
              dependency: 'P1-16',
              reason: 'Ingresso da oficina: ocorrência e participação são da P1-16.',
            }
          : {
              status: 'completed',
              operationId: command.operationId,
              source: { kind: 'purchase', id: randomUUID(), version: command.generation },
              grantIds: [randomUUID()],
              allocationIds: [],
            }
      receipts.set(command.operationId, receipt)
      return receipt
    },
    async selectProfiles(command) {
      selections.push(command)
      return {
        operationId: command.operationId,
        allocationIds: command.profileIds.map(() => randomUUID()),
        capacity: 2,
        allocated: command.profileIds.length,
      }
    },
  }
  return {
    port,
    receipts,
    commands,
    selections,
    setDown: (value: boolean) => {
      down = value
    },
  }
}

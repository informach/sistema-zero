import { randomUUID } from 'node:crypto'
import type { SubscriptionCycleAccess } from '@sistemazero/core/billing'
import {
  type ComponentFulfillmentCommand,
  ComponentFulfillmentCommandSchema,
  type ComponentFulfillmentReceipt,
  type ProfileSelectionCommand,
  type PurchaseRefundCommand,
  PurchaseRefundCommandSchema,
  type SubscriptionEndCommand,
  SubscriptionEndCommandSchema,
} from '@sistemazero/core/commerce/family-order'
import {
  type CourseCreditReceipt,
  type CourseCreditReserveCommand,
  FAMILY_PRICE_INCREASE_NOTICE_DAYS,
  FAMILY_QUOTE_ELIGIBILITY_POLICY,
  type FamilyPricingQuote,
  FamilyPricingQuoteSchema,
  type PricingQuoteSnapshot,
  type PurchasedOfferComponent,
  PurchasedOfferComponentSchema,
  prorateByRemainingDays,
} from '@sistemazero/core/family-commerce'
import {
  type ChargeResult,
  type CourseCreditAuthorization,
  type CourseCreditAuthorizations,
  type CourseCreditFacts,
  CreditRefusedError,
  type CreditsPort,
  DeliveryRefusedError,
  type FamilyAuthority,
  FamilyOrderConflictError,
  type LibraryDirectory,
  type MembersDelivery,
  OrderDependencyUnavailableError,
  type PaymentOrigin,
  type PaymentsPort,
  type WorkshopQuotes,
} from '../../src/server/family-order/ports'

export const QUOTED_AT = '2026-12-01T12:00:00.000Z'

/** Pagador e cartão fictícios, completos como o Payments exige. */
export const PAYER = {
  name: 'Responsável Teste',
  email: 'responsavel@example.invalid',
  document: '52998224725',
  phone: '11999999999',
  birth: '1990-01-01',
  address: {
    street: 'Rua de Teste',
    number: '1',
    neighborhood: 'Centro',
    zipcode: '01000000',
    city: 'São Paulo',
    state: 'SP',
  },
}
export const CARD = { token: 'tok', brand: 'visa', last4: '4242' }

/**
 * Corpos do webhook com os mesmos campos que o Payments envia. O teste de contrato
 * (`family-order-payments-contract.test.ts`) compara estes corpos com os eventos reais do Payments:
 * o produtor atual marca a captura inicial sem prova com `REVIEW_REQUIRED`.
 */
export const paymentEvents = {
  oneTimePaid: (paymentId: string, paidAt: string) => ({
    event: 'payment.paid',
    data: {
      paymentId,
      consumerId: 'funnel',
      providerPaymentId: null,
      txid: 'txid-teste',
      paidAt,
      subscriptionId: null,
    },
  }),
  firstCyclePaid: (paymentId: string, subscriptionId: string, paidAt: string) => ({
    event: 'payment.paid',
    data: {
      paymentId,
      consumerId: 'funnel',
      providerPaymentId: 'cobranca-1',
      txid: null,
      paidAt,
      subscriptionId,
      cycleAccess: { version: 1, kind: 'REVIEW_REQUIRED', reason: 'PERIOD_UNAVAILABLE' } as const,
    },
  }),
  renewalPaid: (
    paymentId: string,
    subscriptionId: string,
    paidAt: string,
    cycleAccess: SubscriptionCycleAccess,
  ) => ({
    event: 'payment.paid',
    data: {
      paymentId,
      consumerId: 'funnel',
      providerPaymentId: 'cobranca-2',
      txid: null,
      paidAt,
      subscriptionId,
      cycleAccess,
    },
  }),
  periodConfirmed: (
    paymentId: string,
    subscriptionId: string,
    paidAt: string,
    cycleAccess: SubscriptionCycleAccess,
  ) => ({
    event: 'payment.subscription_period_confirmed',
    data: { paymentId, consumerId: 'funnel', subscriptionId, paidAt, cycleAccess },
  }),
  expired: (paymentId: string) => ({
    event: 'payment.expired',
    data: { paymentId, consumerId: 'funnel' },
  }),
  failed: (paymentId: string, subscriptionId: string | null) => ({
    event: 'payment.failed',
    data: { paymentId, consumerId: 'funnel', reason: 'recusada', subscriptionId },
  }),
  subscriptionCanceled: (subscriptionId: string, cancellationOrigin = 'EXTERNAL') => ({
    event: 'subscription.canceled',
    data: { subscriptionId, consumerId: 'funnel', cancellationOrigin },
  }),
}
export const verifiedPeriod = (
  startsAt: string,
  endsAt: string,
): Extract<SubscriptionCycleAccess, { kind: 'VERIFIED_PERIOD' }> => ({
  version: 1,
  kind: 'VERIFIED_PERIOD',
  period: { startsAt, endsAt },
})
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
  digitalCatalog: false,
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

export const ANNUAL_PLAN: Item = {
  ...MONTHLY_PLAN,
  description: 'Família completa por 12 meses',
  cents: 319000,
  monthly: false,
  months: 12,
}
export const ANNUAL_EXTRA: Item = {
  ...MONTHLY_EXTRA,
  description: 'Perfil extra por 12 meses',
  cents: 53900,
  monthly: false,
  months: 12,
}

/**
 * Criança extra cotada numa base vigente (coterminal, pró-rata), como o Catalog a devolve: `coTerm`
 * com a licença e a versão da base e a memória da proporção. Padrão: uma extra mensal numa base
 * MENSAL; `item: ANNUAL_EXTRA` com uma base de 12 meses é a anual, e `count` cota várias extras.
 */
export function cotermQuote(
  base: Readonly<{
    licenseId: string
    licenseVersion: number
    periodStart: string
    periodEnd: string
  }> = {
    licenseId: randomUUID(),
    licenseVersion: 3,
    periodStart: '2026-11-11T15:00:00.000Z',
    periodEnd: '2026-12-11T15:00:00.000Z',
  },
  options: Readonly<{ item?: Item; count?: number; extraProfiles?: number }> = {},
) {
  const item = options.item ?? MONTHLY_EXTRA
  const original = familyQuote(Array.from({ length: options.count ?? 1 }, () => item))
  const component = original.components[0],
    line = original.snapshot.lines[0]
  if (!component || !line) throw new Error('Componente ausente.')
  const term = {
    ...base,
    pricingMode: item.monthly ? ('subscription' as const) : ('one_time' as const),
    extraProfiles: options.extraProfiles ?? 0,
  }
  const proration = prorateByRemainingDays({
    referenceCents: line.grossCents,
    referenceStart: base.periodStart,
    referenceEnd: base.periodEnd,
    componentStart: original.snapshot.quotedAt,
  })
  const charged = proration.chargedCents
  const total = charged * original.components.length
  const quote = FamilyPricingQuoteSchema.parse({
    ...original,
    snapshot: {
      ...original.snapshot,
      lines: original.snapshot.lines.map((item) => ({
        ...item,
        discountCents: item.grossCents - charged,
        netCents: charged,
        newMoneyCents: charged,
      })),
      saleTotalCents: total,
      newMoneyChargedCents: total,
    },
    eligibility: {
      ...original.eligibility,
      coverage: {
        ...original.eligibility.coverage,
        activeFamilyPlan: {
          includesGame: true,
          includesFreeTools: true,
          includesDigitalCatalog: true,
          base: term,
        },
        admittedProfiles: 2,
      },
    },
    components: original.components.map((item) => ({
      ...item,
      coTerm: { licenseId: base.licenseId, licenseVersion: base.licenseVersion, proration },
    })),
  })
  return { original, line, base: term, licenseId: base.licenseId, charged, proration, quote }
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
export function pendingStageDoubles(
  familyId: string = randomUUID(),
  libraryId: string = randomUUID(),
) {
  const familyProfiles = new Set<string>()
  const family: FamilyAuthority = {
    buyerFamily: async () => ({ familyId, assertCurrent() {}, remainingMs: () => 2_000 }),
    canSelectProfiles: async (_accountId, id, profileIds) =>
      id === familyId && profileIds.every((profileId) => familyProfiles.has(profileId)),
    coverage: async ({ libraries }) => ({
      asOf: QUOTED_AT,
      activeFamilyPlan: null,
      admittedProfiles: 0,
      gameCoveredProfiles: 0,
      freeToolsCoveredProfiles: 0,
      libraries: libraries.map((library) => ({ library, coveredProfiles: 0 })),
    }),
    // Família de um adulto só: quem compra.
    courseCreditAdults: async (accountId) => [accountId],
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
  return { family, libraries, workshops, familyId, libraryId, familyProfiles }
}

type ChargeKind = 'one_time' | 'subscription'
type PaymentBehavior =
  /** Padrão: cobrança criada e em andamento. */
  | 'open'
  /** Assinatura criada sem o pagamento do 1º ciclo na resposta (contrato real do Payments). */
  | 'no_first_payment'
  /** 1ª cobrança da assinatura recusada: a operadora ainda pode recuperar. */
  | 'refused'
  /** Cobrança criada e já encerrada (cartão avulso recusado). */
  | 'closed'
  /** O Payments prova que nada foi criado. */
  | 'rejected'
  /** A cobrança existe no Payments, mas a resposta se perdeu. */
  | 'lost'

/** Payments simulado só na borda HTTP, idempotente pela chave (nenhuma cobrança é real). */
export function recordingPayments() {
  const paidByKey = new Map<string, PaymentOrigin & { paymentId: string; paidAt: Date }>()
  const paidLookups: string[] = []
  const calls: {
    kind: ChargeKind
    idempotencyKey: string
    amountCents: number
    metadata: Readonly<Record<string, string>>
    courseCredit?: Readonly<{ firstChargeCents: number; courseCreditId: string }> | null
  }[] = []
  /** Cobranças que existem no Payments, inclusive as que tiveram a resposta perdida. */
  const created: (PaymentOrigin & { kind: ChargeKind; paymentId: string })[] = []
  const byKey = new Map<string, (typeof created)[number]>()
  const behavior: Record<ChargeKind, PaymentBehavior> = { one_time: 'open', subscription: 'open' }
  let lookups = 0
  function charge(
    kind: ChargeKind,
    input: Readonly<{
      idempotencyKey: string
      amountCents: number
      metadata: Readonly<Record<string, string>>
      courseCredit?: Readonly<{ firstChargeCents: number; courseCreditId: string }> | null
    }>,
  ): ChargeResult {
    calls.push({
      kind,
      idempotencyKey: input.idempotencyKey,
      amountCents: input.amountCents,
      metadata: input.metadata,
      ...(input.courseCredit ? { courseCredit: input.courseCredit } : {}),
    })
    const mode = behavior[kind]
    if (mode === 'rejected') return { state: 'rejected', reason: 'Dados recusados.' }
    let payment = byKey.get(input.idempotencyKey)
    if (!payment) {
      payment = {
        kind,
        paymentId: randomUUID(),
        subscriptionId: kind === 'subscription' ? randomUUID() : null,
        orderId: input.metadata.familyOrderId ?? '',
        chargeId: input.metadata.chargeId ?? '',
        // O pagamento criado é o da primeira cobrança (a reduzida pelo crédito do curso).
        amountCents: input.courseCredit?.firstChargeCents ?? input.amountCents,
      }
      created.push(payment)
      byKey.set(input.idempotencyKey, payment)
    }
    if (mode === 'lost') return { state: 'unknown' }
    return {
      state: 'recorded',
      paymentId: mode === 'no_first_payment' ? null : payment.paymentId,
      subscriptionId: payment.subscriptionId,
      outcome: mode === 'refused' || mode === 'closed' ? mode : 'open',
    }
  }
  const port: PaymentsPort = {
    async lookupPaidOneTime(key: string) {
      paidLookups.push(key)
      return paidByKey.get(key) ?? null
    },
    createOneTime: async (input) => charge('one_time', input),
    createSubscription: async (input) => charge('subscription', input),
    async origin(paymentId) {
      lookups += 1
      const payment = created.find((item) => item.paymentId === paymentId)
      if (!payment) return null
      const { orderId, chargeId, amountCents, subscriptionId } = payment
      return { orderId, chargeId, amountCents, subscriptionId }
    },
  }
  const paymentOf = (kind: ChargeKind) => {
    const payment = created.find((item) => item.kind === kind)
    if (!payment) throw new Error(`Nenhuma cobrança ${kind} foi criada.`)
    return payment
  }
  return {
    port,
    paidByKey,
    paidLookups,
    calls,
    created,
    behavior,
    lookups: () => lookups,
    oneTime: () => paymentOf('one_time').paymentId,
    subscription: () => {
      const payment = paymentOf('subscription')
      return { paymentId: payment.paymentId, subscriptionId: payment.subscriptionId as string }
    },
  }
}

/** `down` = a chamada não chegou; `lost` = executou, mas a resposta se perdeu. */
type CreditFailure = Readonly<{
  call: 'reserve' | 'start' | 'apply' | 'release'
  mode: 'down' | 'lost'
}>
type Claim = CourseCreditReceipt['claim']

/**
 * Dublê do contrato do Payments para o crédito do curso (a prova SQL real está em
 * packages/payments/tests/db/course-credit.test.ts): mesma operação devolve a mesma reserva,
 * iniciar registra as cobranças, transição depois do fim é recusada. `balance` = quanto o curso
 * ainda pode abater; acima disso a reserva é recusada como o Payments recusa a origem.
 */
export function inMemoryCredits(balance: number) {
  const calls: CreditFailure['call'][] = []
  const applications = new Map<string, Claim>()
  const targets = new Map<string, string>()
  const byOperation = new Map<string, string>()
  const refused = new Map<string, CourseCreditReserveCommand>()
  let available = balance
  let failure: CreditFailure | null = null
  const receipt = (id: string): CourseCreditReceipt => {
    const claim = applications.get(id)
    if (!claim) throw new CreditRefusedError('conflict', 'Reserva do crédito não encontrada.')
    return { claim }
  }
  async function guarded(call: CreditFailure['call'], run: () => CourseCreditReceipt) {
    calls.push(call)
    const unavailable = new OrderDependencyUnavailableError('payments', 'Payments fora do ar.')
    if (failure?.call === call && failure.mode === 'down') throw unavailable
    const result = run()
    if (failure?.call === call) throw unavailable
    return result
  }
  function move(id: string, state: Claim['state'], from: readonly Claim['state'][]) {
    const current = receipt(id).claim
    if (current.state === state) return receipt(id)
    if (!from.includes(current.state))
      throw new CreditRefusedError('conflict', 'A reserva do crédito já terminou de outro jeito.')
    if (state === 'released') available += current.amountCents
    applications.set(id, {
      ...current,
      state,
      releaseReason: state === 'released' ? 'BEFORE_TARGET_EXECUTION' : null,
      updatedAt: new Date().toISOString(),
    })
    return receipt(id)
  }
  const port: CreditsPort = {
    reserve: (command) =>
      guarded('reserve', () => {
        const negative = refused.get(command.operationId)
        if (negative && JSON.stringify(negative) !== JSON.stringify(command))
          throw new CreditRefusedError('conflict', 'Esta operação já foi usada com outro pedido.')
        if (negative)
          throw new CreditRefusedError(
            'not_available',
            'O pagamento do curso não pode mais gerar crédito.',
          )
        const known = byOperation.get(command.operationId)
        if (known) return receipt(known)
        if (available < command.amountCents) {
          refused.set(command.operationId, command)
          throw new CreditRefusedError(
            'not_available',
            'O pagamento do curso não pode mais gerar crédito.',
          )
        }
        available -= command.amountCents
        const id = randomUUID()
        const at = new Date().toISOString()
        applications.set(id, {
          id,
          operationId: command.operationId,
          orderId: command.orderId,
          familyId: command.familyId,
          sourcePaymentId: command.sourcePaymentId,
          ownerAccountId: command.buyerAccountId,
          buyerAccountId: command.buyerAccountId,
          amountCents: command.amountCents,
          state: 'reserved',
          releaseReason: null,
          createdAt: at,
          updatedAt: at,
        })
        byOperation.set(command.operationId, id)
        return receipt(id)
      }),
    start: (id, list) =>
      guarded('start', () => {
        const key = JSON.stringify(list)
        const known = targets.get(id)
        if (known !== undefined && known !== key)
          throw new CreditRefusedError('conflict', 'Cobranças diferentes das já iniciadas.')
        if (known === undefined && receipt(id).claim.state !== 'reserved')
          throw new CreditRefusedError(
            'conflict',
            'A reserva do crédito já terminou de outro jeito.',
          )
        targets.set(id, key)
        return move(id, 'executing', ['reserved'])
      }),
    apply: (id, zeroCharge) =>
      guarded('apply', () => {
        const state = receipt(id).claim.state
        if (state !== 'applied' && zeroCharge !== (state === 'reserved'))
          throw new CreditRefusedError('conflict', 'Aplicação incoerente com as cobranças.')
        return move(id, 'applied', ['reserved', 'executing'])
      }),
    release: (id) => guarded('release', () => move(id, 'released', ['reserved', 'executing'])),
  }
  return {
    port,
    applications,
    calls,
    available: () => available,
    states: () => [...applications.values()].map((item) => item.state),
    /** Encerra por fora (simula uma divergência que só uma pessoa resolve). */
    forceRelease: (id: string) => move(id, 'released', ['reserved', 'executing']),
    fail: (value: CreditFailure | null) => {
      failure = value
    },
  }
}

/** Pagamento do curso avulso usado nos cenários de crédito. */
export const COURSE_PAYMENT_ID = '7c0f8a0e-5b8e-4c43-9a71-3f6d0b1e2a44'

/**
 * Fatos do crédito do curso (Members e Payments) para os cenários: um curso do comprador, pago e
 * dentro do prazo. `paid` muda quanto ele vale; `refunded`/`expired` mudam a elegibilidade.
 */
export function courseCreditFacts() {
  const state = {
    paidCents: 0,
    refunded: false,
    accessEndsAt: null as string | null,
    claim: null as Claim | null,
  }
  const port: CourseCreditFacts = {
    purchases: async (accountIds) =>
      state.paidCents > 0 && accountIds[0]
        ? [
            {
              paymentId: COURSE_PAYMENT_ID,
              accountId: accountIds[0],
              name: 'Curso avulso',
              accessEndsAt: state.accessEndsAt,
            },
          ]
        : [],
    sources: async (accountIds, paymentIds) =>
      state.paidCents > 0 && accountIds[0] && paymentIds.includes(COURSE_PAYMENT_ID)
        ? [
            {
              paymentId: COURSE_PAYMENT_ID,
              ownerAccountId: accountIds[0],
              paidCents: state.paidCents,
              settled: true,
              refunded: state.refunded,
              claim: state.claim,
            },
          ]
        : [],
  }
  return { port, state }
}

type MembersMode = 'up' | 'down' | 'lost'

/**
 * Dublê do contrato do módulo de entrega do Members (a prova SQL real, com uma licença por
 * operação, está em packages/members/tests/db/commerce-fulfillment.test.ts). Valida o comando com
 * o schema real, repete o recibo da mesma operação e exige a versão seguinte da fonte, como o
 * Members. Pode ficar fora do ar, perder a resposta depois de entregar ou recusar.
 */
export function membersDouble() {
  const receipts = new Map<string, ComponentFulfillmentReceipt>()
  const versions = new Map<string, number>()
  const commands: ComponentFulfillmentCommand[] = []
  const selections: ProfileSelectionCommand[] = []
  const subscriptionEnds: SubscriptionEndCommand[] = []
  /** Decisão 5: estornos pedidos e a marca por entrega (a entrega depois dela não concede). */
  const refunds: PurchaseRefundCommand[] = []
  const refunded = new Set<string>()
  let mode: MembersMode = 'up'
  let refusal: string | null = null
  const unavailable = () => new OrderDependencyUnavailableError('members', 'Members indisponível.')
  const port: MembersDelivery = {
    async fulfill(raw) {
      if (mode === 'down') throw unavailable()
      const parsed = ComponentFulfillmentCommandSchema.safeParse(raw)
      if (!parsed.success)
        throw new OrderDependencyUnavailableError(
          'members',
          parsed.error.issues[0]?.message ?? 'Comando inválido.',
        )
      const command = parsed.data
      commands.push(command)
      const known = receipts.get(command.operationId)
      if (known) return known
      if (refunded.has(command.operationId))
        return {
          status: 'needs_review',
          operationId: command.operationId,
          reason: 'O pagamento desta entrega foi estornado; nada foi concedido.',
        }
      if (refusal) throw new DeliveryRefusedError(refusal)
      let receipt: ComponentFulfillmentReceipt
      if (command.component.duration.kind === 'workshop_occurrences')
        receipt = {
          status: 'awaiting_dependency',
          operationId: command.operationId,
          dependency: 'P1-16',
          reason: 'Ingresso da oficina: ocorrência e participação são da P1-16.',
        }
      else {
        const source = `${command.orderId}:${command.componentId}`
        if ((versions.get(source) ?? 0) !== command.generation - 1)
          throw new DeliveryRefusedError('A fonte foi alterada; recarregue antes de continuar.')
        versions.set(source, command.generation)
        receipt = {
          status: 'completed',
          operationId: command.operationId,
          source: { kind: 'purchase', id: randomUUID(), version: command.generation },
          grantIds: [randomUUID()],
          allocationIds: [],
        }
      }
      receipts.set(command.operationId, receipt)
      if (mode === 'lost') throw unavailable()
      return receipt
    },
    async endSubscription(raw) {
      if (mode === 'down') throw unavailable()
      const command = SubscriptionEndCommandSchema.parse(raw)
      subscriptionEnds.push(command)
      return { status: 'completed', operationId: command.operationId, sources: [] }
    },
    async refundPurchase(raw) {
      if (mode === 'down') throw unavailable()
      const command = PurchaseRefundCommandSchema.parse(raw)
      refunds.push(command)
      refunded.add(command.fulfillmentOperationId)
      const delivered = receipts.get(command.fulfillmentOperationId)
      if (delivered?.status !== 'completed')
        return { status: 'not_delivered', operationId: command.operationId }
      return {
        status: 'completed',
        operationId: command.operationId,
        effect: 'revoked',
        source: { ...delivered.source, version: delivered.source.version + 1 },
      }
    },
    async endLicenseEarly(command) {
      if (mode === 'down') throw unavailable()
      return { status: 'not_active', operationId: command.operationId, reason: 'Sem fonte.' }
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
    subscriptionEnds,
    refunds,
    versionOf: (orderId: string, componentId: string) =>
      versions.get(`${orderId}:${componentId}`) ?? 0,
    setMode: (value: MembersMode) => {
      mode = value
    },
    refuse: (reason: string | null) => {
      refusal = reason
    },
  }
}

/** Autorizações do titular em memória, com a mesma regra da tabela (uma viva por família e curso). */
export function memoryCourseCreditAuthorizations(): CourseCreditAuthorizations & {
  rows: (CourseCreditAuthorization & { revokedAt: string | null })[]
} {
  const rows: (CourseCreditAuthorization & { revokedAt: string | null })[] = []
  const live = () => rows.filter((row) => row.revokedAt === null)
  return {
    rows,
    async live(familyId, paymentIds) {
      return live().filter(
        (row) => row.familyId === familyId && paymentIds.includes(row.sourcePaymentId),
      )
    },
    async ofOwner(ownerAccountId) {
      return live().filter((row) => row.ownerAccountId === ownerAccountId)
    },
    async grant(input) {
      const current = live().find(
        (row) => row.familyId === input.familyId && row.sourcePaymentId === input.sourcePaymentId,
      )
      if (current && current.ownerAccountId !== input.ownerAccountId)
        throw new FamilyOrderConflictError('Este curso já tem outra autorização na família.')
      if (current?.granteeAccountId === input.granteeAccountId)
        return { authorization: current, created: false }
      if (current) current.revokedAt = input.now.toISOString()
      const row = {
        id: randomUUID(),
        familyId: input.familyId,
        sourcePaymentId: input.sourcePaymentId,
        ownerAccountId: input.ownerAccountId,
        granteeAccountId: input.granteeAccountId,
        grantedAt: input.now.toISOString(),
        revokedAt: null,
      }
      rows.push(row)
      return { authorization: row, created: true }
    },
    async revoke(input) {
      const current = live().find(
        (row) =>
          row.familyId === input.familyId &&
          row.sourcePaymentId === input.sourcePaymentId &&
          row.ownerAccountId === input.ownerAccountId,
      )
      if (!current) return false
      current.revokedAt = input.now.toISOString()
      return true
    },
  }
}

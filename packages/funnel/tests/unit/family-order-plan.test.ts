import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { fundingGroups } from '@sistemazero/core/commerce/family-order'
import {
  FamilyPricingQuoteSchema,
  type PurchasedOfferComponent,
  type PurchasedOfferSnapshotV2,
} from '@sistemazero/core/family-commerce'
import { buildFamilyOrder } from '../../src/server/family-order/build-order'
import {
  creditDecision,
  deriveDelivery,
  deriveOrderState,
  planOperations,
} from '../../src/server/family-order/plan'
import { FamilyOrderValidationError } from '../../src/server/family-order/ports'
import { readOrderSnapshot, snapshotSha256 } from '../../src/server/family-order/snapshot'
import {
  ANNUAL_EXTRA,
  ANNUAL_LIBRARY,
  ANNUAL_PLAN,
  acceptancesFor,
  cotermQuote,
  familyQuote,
  MONTHLY_EXTRA,
  MONTHLY_PLAN,
} from '../fixtures/family-order'

const PAID = new Date('2026-12-01T12:05:00.000Z')

function build(items: Parameters<typeof familyQuote>[0]) {
  const quote = familyQuote(items)
  return buildFamilyOrder({
    orderId: randomUUID(),
    accountId: randomUUID(),
    quote,
    acceptances: acceptancesFor(quote),
    libraryIds: { school: randomUUID() },
    workshops: [],
    courseCredit: null,
    acceptedAt: '2026-12-01T12:02:00.000Z',
  })
}
const funded = (componentId: string) => ({
  componentId,
  fundingState: 'funded' as const,
  fundedAt: PAID,
  reviewReason: null,
})
function edited(
  snapshot: PurchasedOfferSnapshotV2,
  change: (component: PurchasedOfferComponent) => PurchasedOfferComponent,
): PurchasedOfferSnapshotV2 {
  return { ...snapshot, components: snapshot.components.map(change) }
}
const empty = { fundings: [], charges: [], cycles: [], operations: [] }

function buildCoterm(quote: ReturnType<typeof cotermQuote>['quote']) {
  return buildFamilyOrder({
    orderId: randomUUID(),
    accountId: randomUUID(),
    quote,
    acceptances: acceptancesFor(quote),
    libraryIds: {},
    workshops: [],
    courseCredit: null,
    acceptedAt: '2026-12-01T12:02:00.000Z',
  })
}

describe('P1-05: regras do pedido familiar', () => {
  test('FAM51: cotação antiga de extras agrupados é recusada antes do pedido', () => {
    const original = familyQuote([MONTHLY_PLAN, MONTHLY_EXTRA])
    const extraId = original.components.find(
      (item) => item.unit === 'additional_profile',
    )?.componentId
    const lines = original.snapshot.lines.map((line) =>
      line.componentId === extraId
        ? {
            ...line,
            qualifyingQuantity: 2,
            billableQuantity: 2,
            blocks: line.blocks.map((block) => ({
              ...block,
              through: 2,
              quantity: 2,
              subtotalCents: 2 * block.subtotalCents,
            })),
            grossCents: 2 * line.grossCents,
            netCents: 2 * line.netCents,
            newMoneyCents: 2 * line.newMoneyCents,
          }
        : line,
    )
    const total = lines.reduce((sum, line) => sum + line.netCents, 0)
    const quote = FamilyPricingQuoteSchema.parse({
      ...original,
      snapshot: { ...original.snapshot, lines, saleTotalCents: total, newMoneyChargedCents: total },
      components: original.components.map((item) =>
        item.componentId === extraId ? { ...item, quantity: 2 } : item,
      ),
    })
    expect(() =>
      buildFamilyOrder({
        orderId: randomUUID(),
        accountId: randomUUID(),
        quote,
        acceptances: acceptancesFor(quote),
        libraryIds: {},
        workshops: [],
        courseCredit: null,
        acceptedAt: '2026-12-01T12:02:00.000Z',
      }),
    ).toThrow('Cada criança extra exige um componente individual')
  })

  test('FAM-25: base e extras têm calendário único; biblioteca conserva seu financiamento', () => {
    const { snapshot } = build([ANNUAL_PLAN, ANNUAL_EXTRA, ANNUAL_LIBRARY])
    const [base, extra, library] = snapshot.components
    if (!base || !extra || !library) throw new Error('Grupo familiar de teste incompleto')
    const later = new Date(PAID.getTime() + 2 * 86400000)
    const components = [
      funded(base.id),
      { ...funded(extra.id), fundedAt: later },
      funded(library.id),
    ]
    const planned = planOperations({ snapshot, ...empty, components })
    expect(planned.reviews).toEqual([])
    const baseOp = planned.operations.find((item) => item.componentId === base.id)
    const extraOp = planned.operations.find((item) => item.componentId === extra.id)
    expect(baseOp?.fundedAt).toEqual(later)
    expect(baseOp?.period?.startsAt).toBe(later.toISOString())
    expect(extraOp?.period).toEqual(baseOp?.period)
    expect(
      planned.operations.find((item) => item.componentId === library.id)?.period?.startsAt,
    ).toBe(PAID.toISOString())
    const pending = planOperations({
      snapshot,
      ...empty,
      components: [
        funded(base.id),
        { ...funded(extra.id), fundingState: 'pending', fundedAt: null },
        funded(library.id),
      ],
    })
    expect(pending.operations.map((item) => item.componentId)).toEqual([library.id])
  })

  test('FAM-25: operação já aceita, até sem ACK, não muda por conciliação posterior', () => {
    const { snapshot } = build([ANNUAL_PLAN, ANNUAL_EXTRA])
    const [base, extra] = snapshot.components
    if (!base || !extra) throw new Error('Grupo familiar de teste incompleto')
    const original = planOperations({
      snapshot,
      ...empty,
      components: [funded(base.id), funded(extra.id)],
    }).operations.find((item) => item.componentId === base.id)
    if (!original) throw new Error('Operação-base de teste ausente')
    for (const state of ['pending', 'running', 'completed', 'needs_review'] as const) {
      const operation = { ...original, state },
        before = JSON.stringify(operation)
      const plan = planOperations({
        snapshot,
        ...empty,
        components: [
          funded(base.id),
          { ...funded(extra.id), fundedAt: new Date(PAID.getTime() + 86400000) },
        ],
        operations: [operation],
      })
      expect(plan.operations).toEqual([])
      expect(plan.reviews.map((item) => item.componentId)).toEqual([extra.id])
      expect(JSON.stringify(operation)).toBe(before)
    }
  })

  test('proposta Família: criança extra numa base vigente é cobrança única que termina com a base', () => {
    const { original, line, base, licenseId, charged, quote } = cotermQuote()
    expect(charged).toBeGreaterThan(0)
    expect(charged).toBeLessThan(line.grossCents)
    const built = buildCoterm(quote)
    const extra = built.snapshot.components[0]
    expect(extra).toMatchObject({
      grossCents: line.grossCents,
      discountCents: line.grossCents - charged,
      netCents: charged,
      billingAgreementRef: null,
      autoRenew: false,
      duration: {
        kind: 'co_termed',
        parentComponentId: licenseId,
        parentContractVersion: 3,
        endsAt: base.periodEnd,
      },
      delivery: {
        kind: 'family_profile_extension',
        parent: { kind: 'existing_family_license', licenseId, expectedLicenseVersion: 3 },
      },
    })
    expect(built.snapshot.pricingMode).toBe('one_time')
    const groups = fundingGroups(built.snapshot.components)
    expect(groups.recurring).toHaveLength(0)
    expect(groups.oneTime.map((item) => item.componentId)).toEqual([extra?.id as string])
    // Sem a base cotada o mesmo extra não é coterminal: a cotação recusa o documento.
    expect(() =>
      FamilyPricingQuoteSchema.parse({
        ...quote,
        eligibility: original.eligibility,
      }),
    ).toThrow()
    // A vigência paga vai até o fim da base, nunca um ciclo próprio.
    const plan = planOperations({
      ...empty,
      snapshot: built.snapshot,
      components: [funded(extra?.id as string)],
    })
    expect(plan.operations).toMatchObject([
      { generation: 1, cyclePaymentId: null, period: { endsAt: base.periodEnd } },
    ])
  })

  test('proposta Família: a extra na mensalidade renova só nos ciclos da base pagos com ela', () => {
    const { base, quote } = cotermQuote()
    const built = buildCoterm(quote)
    const extraId = built.snapshot.components[0]?.id as string
    const first = {
      componentId: extraId,
      generation: 1,
      state: 'completed' as const,
      period: { startsAt: '2026-12-01T12:05:00.000Z', endsAt: base.periodEnd },
      cyclePaymentId: null,
    }
    const cycle = (paidAt: string, startsAt: string, endsAt: string, baseDelivered = true) => ({
      paymentId: randomUUID(),
      paidAt: new Date(paidAt),
      period: { startsAt, endsAt },
      baseDelivered,
    })
    const january = cycle('2026-12-11T15:10:00.000Z', base.periodEnd, '2027-01-11T15:00:00.000Z')
    const february = cycle(
      '2027-01-11T15:10:00.000Z',
      '2027-01-11T15:00:00.000Z',
      '2027-02-11T15:00:00.000Z',
    )
    const plan = (rider: Parameters<typeof planOperations>[0]['riders']) =>
      planOperations({
        ...empty,
        snapshot: built.snapshot,
        components: [funded(extraId)],
        operations: [first],
        riders: rider,
      })
    const joinedAt = new Date('2026-12-02T10:00:00.000Z')
    // Entrou na mensalidade antes da renovação: cada ciclo pago da base é uma geração nova.
    expect(
      plan([{ componentId: extraId, joinedAt, leftAt: null, cycles: [february, january] }]),
    ).toEqual({
      operations: [
        {
          componentId: extraId,
          generation: 2,
          fundedAt: january.paidAt,
          period: january.period,
          cyclePaymentId: january.paymentId,
        },
        {
          componentId: extraId,
          generation: 3,
          fundedAt: february.paidAt,
          period: february.period,
          cyclePaymentId: february.paymentId,
        },
      ],
      reviews: [],
    })
    // Saiu antes da cobrança de fevereiro: fevereiro não leva a extra (o pago fica).
    expect(
      plan([
        {
          componentId: extraId,
          joinedAt,
          leftAt: new Date('2027-01-05T00:00:00.000Z'),
          cycles: [january, february],
        },
      ]).operations.map((item) => item.generation),
    ).toEqual([2])
    // Ciclo pago antes de a extra entrar não a renova.
    expect(
      plan([
        {
          componentId: extraId,
          joinedAt: new Date('2026-12-20T00:00:00.000Z'),
          cycles: [january],
          leftAt: null,
        },
      ]).operations,
    ).toEqual([])
    // A base daquele ciclo ainda não foi entregue: espera, sem pular para o seguinte.
    expect(
      plan([
        {
          componentId: extraId,
          joinedAt,
          leftAt: null,
          cycles: [{ ...january, baseDelivered: false }, february],
        },
      ]).operations,
    ).toEqual([])
    // Ciclo que não emenda no período da extra vai para a equipe.
    expect(
      plan([{ componentId: extraId, joinedAt, leftAt: null, cycles: [february] }]).reviews,
    ).toEqual([{ componentId: extraId, reason: expect.stringContaining('não emenda') }])
    // Geração já planejada para o ciclo não se repete; sem a extra registrada, nada renova.
    expect(
      planOperations({
        ...empty,
        snapshot: built.snapshot,
        components: [funded(extraId)],
        operations: [
          first,
          {
            componentId: extraId,
            generation: 2,
            state: 'pending',
            period: january.period,
            cyclePaymentId: january.paymentId,
          },
        ],
        riders: [{ componentId: extraId, joinedAt, leftAt: null, cycles: [january] }],
      }).operations,
    ).toEqual([])
    expect(plan(undefined).operations).toEqual([])
  })

  test('proposta Família: a renovação do plano de 12 meses começa no fim do atual e leva a extra junto', () => {
    const original = familyQuote([ANNUAL_PLAN, ANNUAL_EXTRA])
    const [plan, extra] = original.components
    if (!plan || !extra) throw new Error('Componente ausente.')
    const licenseId = randomUUID()
    const END = '2026-12-20T15:00:00.000Z'
    const NEXT_END = '2027-12-20T15:00:00.000Z'
    const renewsLicense = { licenseId, licenseVersion: 2, startsAt: END, endsAt: NEXT_END }
    const quote = FamilyPricingQuoteSchema.parse({
      ...original,
      eligibility: {
        ...original.eligibility,
        coverage: {
          ...original.eligibility.coverage,
          activeFamilyPlan: {
            includesGame: true,
            includesFreeTools: true,
            includesDigitalCatalog: true,
            base: {
              licenseId,
              licenseVersion: 2,
              pricingMode: 'one_time',
              periodStart: '2025-12-20T15:00:00.000Z',
              periodEnd: END,
              extraProfiles: 1,
              renewed: false,
            },
          },
          admittedProfiles: 3,
        },
      },
      components: [{ ...plan, renewsLicense }, extra],
    })
    const built = buildFamilyOrder({
      orderId: randomUUID(),
      accountId: randomUUID(),
      quote,
      acceptances: acceptancesFor(quote),
      libraryIds: {},
      workshops: [],
      courseCredit: null,
      acceptedAt: '2026-12-01T12:02:00.000Z',
    })
    const [base, child] = built.snapshot.components
    expect(base?.acquisition).toEqual({
      kind: 'renew_license',
      targetLicenseId: licenseId,
      expectedLicenseVersion: 2,
      acquiredStartsAt: END,
      acquiredEndsAt: NEXT_END,
    })
    // A extra da renovação entra no período novo pelo preço cheio, sem proporcionalidade.
    expect(child).toMatchObject({
      netCents: ANNUAL_EXTRA.cents,
      acquisition: { kind: 'scheduled_license', startsAt: END, endsAt: NEXT_END },
      autoRenew: false,
      billingAgreementRef: null,
    })
    // O período entregue é o da renovação, mesmo pago antes do fim do plano atual.
    const planned = planOperations({
      ...empty,
      snapshot: built.snapshot,
      components: [funded(base?.id as string), funded(child?.id as string)],
    })
    expect(planned.operations.map((item) => item.period)).toEqual([
      { startsAt: END, endsAt: NEXT_END },
      { startsAt: END, endsAt: NEXT_END },
    ])
  })

  test('a entrega conserva o destino de biblioteca congelado pela quote, sem redirecionar pelo slug', () => {
    const original = familyQuote([ANNUAL_LIBRARY]),
      component = original.components[0],
      libraryId = randomUUID()
    if (!component) throw new Error('Componente ausente.')
    const quote = {
      ...original,
      components: [{ ...component, libraryBinding: { libraryId, slug: 'school' } }],
    }
    const input = {
      orderId: randomUUID(),
      accountId: randomUUID(),
      quote,
      acceptances: acceptancesFor(quote),
      libraryIds: { school: libraryId },
      workshops: [],
      courseCredit: null,
      acceptedAt: '2026-12-01T12:02:00.000Z',
    }
    expect(buildFamilyOrder(input).snapshot.components[0]?.delivery).toMatchObject({
      kind: 'resource_access',
      resources: [{ kind: 'activity_library', libraryId, catalogAudience: 'family' }],
    })
    expect(() => buildFamilyOrder({ ...input, libraryIds: { school: randomUUID() } })).toThrow(
      FamilyOrderValidationError,
    )
    expect(() => buildFamilyOrder({ ...input, libraryIds: {} })).toThrow(FamilyOrderValidationError)
  })
  test('componente avulso pago ganha uma operação; vigência vencida vai para revisão, nunca sem fim', () => {
    const { snapshot } = build([ANNUAL_LIBRARY])
    const id = snapshot.components[0]?.id as string
    const plan = planOperations({ ...empty, snapshot, components: [funded(id)] })
    expect(plan.operations).toMatchObject([
      { generation: 1, cyclePaymentId: null, period: { endsAt: '2027-12-01T12:05:00.000Z' } },
    ])
    const expired = edited(snapshot, (component) => ({
      ...component,
      duration: {
        kind: 'co_termed',
        parentEntitlementId: 'x',
        endsAt: '2026-11-30T12:00:00.000Z',
      } as never,
    }))
    const review = planOperations({ ...empty, snapshot: expired, components: [funded(id)] })
    expect(review.operations).toHaveLength(0)
    expect(review.reviews).toMatchObject([{ componentId: id }])
  })

  test('componente não pago, retido ou já planejado não ganha operação', () => {
    const { snapshot } = build([ANNUAL_LIBRARY])
    const id = snapshot.components[0]?.id as string
    const period = { startsAt: PAID.toISOString(), endsAt: '2027-12-01T12:05:00.000Z' }
    const existing = {
      componentId: id,
      generation: 1,
      state: 'pending' as const,
      period,
      cyclePaymentId: null,
    }
    for (const input of [
      { components: [{ ...funded(id), fundingState: 'pending' as const, fundedAt: null }] },
      { components: [{ ...funded(id), reviewReason: 'retido' }] },
      { components: [funded(id)], operations: [existing] },
    ])
      expect(planOperations({ ...empty, snapshot, ...input })).toEqual({
        operations: [],
        reviews: [],
      })
  })

  test('perfil extra espera o plano do pedido e vai para revisão se o plano não foi financiado', () => {
    const { snapshot } = build([MONTHLY_PLAN, MONTHLY_EXTRA])
    const [plan, extra] = snapshot.components
    if (!plan || !extra) throw new Error('Componentes ausentes.')
    // Extra avulso (12 meses) ligado ao plano mensal: financiamentos diferentes.
    const mixed = edited(snapshot, (component) =>
      component.id === extra.id
        ? { ...component, duration: { kind: 'calendar_months', months: 12 } }
        : component,
    )
    const waiting = { ...funded(plan.id), fundingState: 'pending' as const, fundedAt: null }
    const base = { ...empty, snapshot: mixed, components: [waiting, funded(extra.id)] }
    expect(planOperations(base)).toEqual({ operations: [], reviews: [] })
    const refused = planOperations({
      ...base,
      fundings: [{ componentId: plan.id, state: 'failed' }],
    })
    expect(refused.operations).toHaveLength(0)
    expect(refused.reviews).toMatchObject([{ componentId: extra.id }])
    expect(
      planOperations({ ...base, components: [funded(plan.id), funded(extra.id)] }).operations.map(
        (item) => item.componentId,
      ),
    ).toEqual([extra.id])
  })

  test('crédito acompanha o financiamento gravado, e não o que chegar depois', () => {
    const charge = (
      kind: 'one_time' | 'subscription',
      state: 'pending' | 'dispatched' | 'paid' | 'failed',
    ) => ({ kind, state })
    const credit = (state: 'pending' | 'confirmed' | 'failed') => [
      { sourceKind: 'credit' as const, state },
    ]
    const open = { fundings: credit('pending') }
    for (const [charges, expected] of [
      [[], 'apply'],
      [[charge('one_time', 'paid')], 'apply'],
      [[charge('one_time', 'dispatched')], 'wait'],
      [[charge('one_time', 'failed'), charge('subscription', 'paid')], 'release'],
      [[charge('one_time', 'paid'), charge('subscription', 'dispatched')], 'apply'],
      [[charge('subscription', 'pending')], 'wait'],
      [[charge('subscription', 'dispatched')], 'wait'],
      [[charge('subscription', 'paid')], 'apply'],
      [[charge('subscription', 'failed')], 'release'],
    ] as const)
      expect(creditDecision({ ...open, charges })).toBe(expected)
    // Pedido encerrado devolve, mesmo sem cobranças ou com pagamento atrasado.
    for (const charges of [[], [charge('one_time', 'paid')]])
      expect(creditDecision({ charges, fundings: credit('failed') })).toBe('release')
  })

  test('a entrega mostrada é a da primeira geração ainda aberta', () => {
    expect(deriveDelivery(null, [])).toBe('pending')
    expect(
      deriveDelivery(null, [
        { generation: 2, state: 'pending' },
        { generation: 1, state: 'completed' },
      ]),
    ).toBe('pending')
    expect(deriveDelivery(null, [{ generation: 1, state: 'completed' }])).toBe('completed')
    expect(deriveDelivery('retido', [{ generation: 1, state: 'completed' }])).toBe('needs_review')
  })

  test('estado do pedido: revisão vence tudo e financiamento em aberto segura o pedido', () => {
    const component = (
      componentId: string,
      fundingState: 'pending' | 'funded',
      deliveryState: 'pending' | 'completed' | 'needs_review',
    ) => ({ componentId, fundingState, deliveryState })
    const base = {
      current: 'awaiting_payment' as const,
      reviewReason: null,
      cycles: [],
      components: [component('a', 'funded', 'completed'), component('b', 'pending', 'pending')],
    }
    const fundings = (a: 'pending' | 'confirmed' | 'failed', b: typeof a) => [
      { componentId: 'a', state: a },
      { componentId: 'b', state: b },
    ]
    expect(deriveOrderState({ ...base, fundings: fundings('confirmed', 'pending') })).toBe(
      'awaiting_payment',
    )
    expect(deriveOrderState({ ...base, fundings: fundings('confirmed', 'failed') })).toBe(
      'fulfilled',
    )
    expect(
      deriveOrderState({
        ...base,
        fundings: fundings('confirmed', 'failed'),
        cycles: [{ state: 'awaiting_period' }],
      }),
    ).toBe('paid_pending_fulfillment')
    expect(deriveOrderState({ ...base, fundings: fundings('failed', 'failed') })).toBe('canceled')
    expect(
      deriveOrderState({ ...base, current: 'expired', fundings: fundings('failed', 'failed') }),
    ).toBe('expired')
    expect(
      deriveOrderState({
        ...base,
        reviewReason: 'Snapshot V2 inválido',
        fundings: fundings('confirmed', 'confirmed'),
      }),
    ).toBe('needs_review')
    // Parte confirmada e parte recusada no mesmo componente: dinheiro sem entrega possível.
    expect(
      deriveOrderState({
        ...base,
        fundings: [
          { componentId: 'a', state: 'confirmed' },
          { componentId: 'b', state: 'confirmed' },
          { componentId: 'b', state: 'failed' },
        ],
      }),
    ).toBe('needs_review')
  })

  test('o hash do snapshot não depende da ordem das chaves, mas acusa qualquer valor alterado', () => {
    const { snapshot, sha256 } = build([MONTHLY_PLAN, ANNUAL_LIBRARY])
    const reversed = Object.fromEntries(Object.entries(snapshot).reverse())
    const order = { id: snapshot.orderId, snapshotSha256: sha256 }
    expect(snapshotSha256(reversed)).toBe(sha256)
    expect(readOrderSnapshot({ ...order, snapshot: reversed }).ok).toBe(true)
    const changed = edited(snapshot, (component) => ({ ...component, description: 'Outra' }))
    expect(readOrderSnapshot({ ...order, snapshot: changed }).ok).toBe(false)
    const normalizedAway = edited(snapshot, (component) => ({
      ...component,
      description: ` ${component.description} `,
    }))
    expect(readOrderSnapshot({ ...order, snapshot: normalizedAway }).ok).toBe(false)
    expect(readOrderSnapshot({ ...order, id: randomUUID(), snapshot }).ok).toBe(false)
  })

  test('componente sem valor a financiar é recusado, em vez de ficar aberto para sempre', () => {
    const quote = familyQuote([ANNUAL_LIBRARY, MONTHLY_PLAN])
    const line = quote.snapshot.lines[0]
    if (!line) throw new Error('Linha ausente.')
    const free = {
      ...quote,
      snapshot: {
        ...quote.snapshot,
        lines: [
          { ...line, discountCents: line.grossCents, netCents: 0, newMoneyCents: 0 },
          ...quote.snapshot.lines.slice(1),
        ],
        saleTotalCents: 9700,
        newMoneyChargedCents: 9700,
      },
    }
    let error: unknown = null
    try {
      buildFamilyOrder({
        orderId: randomUUID(),
        accountId: randomUUID(),
        quote: free,
        acceptances: acceptancesFor(quote),
        libraryIds: { school: randomUUID() },
        workshops: [],
        courseCredit: null,
        acceptedAt: '2026-12-01T12:02:00.000Z',
      })
    } catch (caught) {
      error = caught
    }
    expect(error instanceof FamilyOrderValidationError && error.message).toBe(
      'Componente sem valor a financiar não entra no pedido.',
    )
  })
})

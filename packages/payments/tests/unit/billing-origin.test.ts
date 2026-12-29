import { expect, test } from 'bun:test'
import { toSubscriptionView } from '../../src/application/mappers/subscription-view'
import {
  billingOriginIdentity,
  readBillingOrigin,
  resolveBillingCycle,
  type SubscriptionBillingSource,
} from '../../src/domain/subscription/billing-origin'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'

const context = {
  subscriptionId: 'local-subscription',
  consumerId: 'funnel',
  provider: 'EFI' as const,
  providerSubscriptionId: '500',
  providerPlanId: '77',
  intervalMonths: 1,
}
const identity = {
  chargeId: 'first',
  source: 'CREATE_RESPONSE' as const,
  reference: 'local-subscription',
  recordedAt: '2027-01-01T12:00:00.000Z',
}
function proof(first: string, current: string, intervalMonths = 1) {
  const origin = billingOriginIdentity({ ...context, intervalMonths }, identity)
  const chargeId = first === current ? 'first' : 'current'
  const source: SubscriptionBillingSource = {
    providerSubscriptionId: '500',
    providerPlanId: '77',
    intervalMonths,
    charges: [
      { chargeId: 'first', createdAt: first },
      ...(first === current ? [] : [{ chargeId, createdAt: current }]),
    ],
  }
  return {
    origin,
    source,
    providerPaymentId: chargeId,
    observedAt: new Date('2035-01-01T00:00:00Z'),
  }
}

for (const [name, first, current, start, end, months] of [
  ['último dia de fevereiro comum', '2027-02-28', '2027-02-28', '2027-02-28', '2027-03-31', 1],
  [
    'dia29 não vira último dia após fevereiro',
    '2027-01-29',
    '2027-02-28',
    '2027-02-28',
    '2027-03-29',
    1,
  ],
  [
    'dia28 em fevereiro bissexto é numérico',
    '2028-02-28',
    '2028-03-28',
    '2028-03-28',
    '2028-04-28',
    1,
  ],
  [
    'dia29 em fevereiro bissexto é último dia',
    '2028-02-29',
    '2028-03-31',
    '2028-03-31',
    '2028-04-30',
    1,
  ],
  ['último dia com trimestre', '2027-01-31', '2027-04-30', '2027-04-30', '2027-07-31', 3],
  [
    'ciclo fora de ordem não usa contador local',
    '2027-01-30',
    '2027-03-30',
    '2027-03-30',
    '2027-04-30',
    1,
  ],
] as const)
  test(name, () => {
    const result = resolveBillingCycle(
      proof(`${first}T12:00:00.000Z`, `${current}T12:00:00.000Z`, months),
    )
    expect(result.access).toEqual({
      version: 1,
      kind: 'VERIFIED_PERIOD',
      period: { startsAt: `${start}T03:00:00.000Z`, endsAt: `${end}T03:00:00.000Z` },
    })
  })

test('UTC após meia-noite ainda pertence ao último dia civil de São Paulo', () => {
  const input = proof('2027-03-01T01:30:00.000Z', '2027-04-01T01:45:00.000Z')
  expect(resolveBillingCycle(input).access).toEqual({
    version: 1,
    kind: 'VERIFIED_PERIOD',
    period: { startsAt: '2027-03-31T03:00:00.000Z', endsAt: '2027-04-30T03:00:00.000Z' },
  })
})

test('sem primeira identidade factual, histórico não escolhe a origem; sem plano/intervalo compatível não há período', () => {
  const input = proof('2027-01-29T12:00:00.000Z', '2027-02-28T12:00:00.000Z')
  for (const source of [
    undefined,
    { ...input.source, charges: input.source.charges.slice(1) },
    { ...input.source, providerPlanId: 'another' },
    { ...input.source, intervalMonths: 2 },
    { ...input.source, providerSubscriptionId: 'another' },
    {
      ...input.source,
      charges: [...input.source.charges, input.source.charges[0]].filter((x) => x !== undefined),
    },
  ])
    expect(resolveBillingCycle({ ...input, source }).access.kind).toBe('REVIEW_REQUIRED')
})

test('data futura/ausente/divergente não transforma dinheiro em licença', () => {
  const input = proof('2027-01-29T12:00:00.000Z', '2027-02-28T12:00:00.000Z')
  expect(
    resolveBillingCycle({ ...input, observedAt: new Date('2027-02-01T00:00:00Z') }).access.kind,
  ).toBe('REVIEW_REQUIRED')
  expect(
    resolveBillingCycle({
      ...input,
      source: { ...input.source, charges: [{ chargeId: 'first', createdAt: 'garbage' }] },
    }).access.kind,
  ).toBe('REVIEW_REQUIRED')
  expect(
    resolveBillingCycle(proof('2027-01-29T12:00:00.000Z', '2027-03-28T12:00:00.000Z')).access.kind,
  ).toBe('REVIEW_REQUIRED')
  expect(
    resolveBillingCycle(proof('2027-01-29T12:00:00.000Z', '2027-02-28T12:00:00.000Z', 3)).access
      .kind,
  ).toBe('REVIEW_REQUIRED')
})

test('âncora confirmada sobrevive à omissão histórica mas nunca muda pela captura/reconsulta', () => {
  const input = proof('2027-01-29T12:00:00.000Z', '2027-02-28T12:00:00.000Z')
  const origin = resolveBillingCycle(input).origin
  expect(origin.calendar?.anchorDay).toBe('2027-01-29')
  expect(
    resolveBillingCycle({
      ...input,
      origin,
      source: { ...input.source, charges: input.source.charges.slice(1) },
    }).access.kind,
  ).toBe('VERIFIED_PERIOD')
  expect(
    resolveBillingCycle({
      ...input,
      origin,
      source: {
        ...input.source,
        charges: input.source.charges.map((x) =>
          x.chargeId === 'first' ? { ...x, createdAt: '2027-01-31T12:00:00.000Z' } : x,
        ),
      },
    }).access,
  ).toEqual({ version: 1, kind: 'REVIEW_REQUIRED', reason: 'SOURCE_DIVERGENCE' })
  expect(() => readBillingOrigin(origin, { ...context, consumerId: 'foreign' })).toThrow()
  expect(() =>
    readBillingOrigin(
      { ...origin, calendar: { ...origin.calendar, anchorDay: '2027-02-30' } },
      context,
    ),
  ).toThrow()
})

test('agregado guarda origem sem promoção, restaura, clona e nunca expõe como metadata/view', () => {
  const subscription = SubscriptionAggregate.create({
    consumerId: context.consumerId,
    providerPlanId: context.providerPlanId,
    intervalMonths: 1,
    amount: Money.fromCents(9700n),
    card: { brand: 'visa', last4: '4242' },
    idempotencyKey: IdempotencyKey.create('origin-test-key'),
  })
  subscription.registerProviderSubscription('500')
  subscription.registerBillingOrigin({ ...identity, reference: subscription.id })
  const stored = SubscriptionAggregate.restore(subscription.toSnapshot())
  const original = stored.billingOrigin
  expect(original?.identity.chargeId).toBe('first')
  if (!original) throw new Error('Missing test origin')
  const result = resolveBillingCycle({
    ...proof('2027-01-29T12:00:00.000Z', '2027-02-28T12:00:00.000Z'),
    origin: original,
  })
  stored.confirmBillingCalendar(result.origin)
  const copy = stored.billingOrigin
  if (!copy) throw new Error('Missing test origin')
  copy.identity.chargeId = 'mutated'
  expect(stored.billingOrigin?.identity.chargeId).toBe('first')
  expect(() => stored.registerBillingOrigin({ ...identity, chargeId: 'other' })).toThrow()
  expect(JSON.stringify(toSubscriptionView(stored))).not.toContain('billingOrigin')
  expect(JSON.stringify(stored.metadata)).not.toContain('EFI_CIVIL_SP_V1')
  // The original observer remains stable; a later identical observation is a no-op.
  stored.confirmBillingCalendar({
    ...result.origin,
    calendar: result.origin.calendar
      ? { ...result.origin.calendar, observedAt: '2035-02-01T00:00:00.000Z' }
      : null,
  })
  expect(stored.billingOrigin?.calendar?.observedAt).toBe(result.origin.calendar?.observedAt)
})

test('nenhuma ordem de comandos permite pricing ou assinatura divergirem da origem imutável', () => {
  const subscription = SubscriptionAggregate.create({
    consumerId: 'funnel',
    providerPlanId: '77',
    intervalMonths: 1,
    amount: Money.fromCents(9700),
    firstChargeAmountInCents: 4850,
    card: { brand: 'visa', last4: '4242' },
    idempotencyKey: IdempotencyKey.create('origin-command-order'),
  })
  subscription.registerProviderSubscription('500')
  subscription.registerBillingOrigin(identity)
  const before = subscription.toSnapshot()
  expect(() => subscription.registerFirstCharge('another')).toThrow()
  expect(subscription.toSnapshot()).toEqual(before)
  expect(() => subscription.registerProviderSubscription('another')).toThrow()
  expect(subscription.toSnapshot()).toEqual(before)
  subscription.registerFirstCharge('first')
  expect(
    SubscriptionAggregate.restore(subscription.toSnapshot()).billingOrigin?.identity.chargeId,
  ).toBe('first')
})

for (const [anchor, early, start, end] of [
  ['2026-12-28', '2027-01-27', '2027-01-28', '2027-02-28'],
  ['2026-12-01', '2026-12-31', '2027-01-01', '2027-02-01'],
  ['2027-01-31', '2027-02-27', '2027-02-28', '2027-03-31'],
  ['2028-01-30', '2028-02-28', '2028-02-29', '2028-03-30'],
] as const)
  test(`antecipação de um dia civil em ${early} preserva a vigência contratada`, () => {
    const input = proof(`${anchor}T12:00:00.000Z`, `${early}T23:59:00.000Z`)
    const previous = {
      chargeId: 'first',
      period: { startsAt: `${anchor}T03:00:00.000Z`, endsAt: `${start}T03:00:00.000Z` },
    }
    const expected = { startsAt: previous.period.endsAt, endsAt: `${end}T03:00:00.000Z` }
    const resolved = resolveBillingCycle({ ...input, paidCycles: [previous] })
    expect(resolved.access).toEqual({ version: 1, kind: 'VERIFIED_PERIOD', period: expected })
    expect(resolved.origin.calendar?.anchorDay).toBe(anchor)
    // Uma análise de retentativa, sem prova do pagamento, continua estrita.
    for (const paidCycles of [
      undefined,
      [],
      [{ ...previous, chargeId: 'different' }],
      [previous, { chargeId: 'other', period: expected }],
    ]) {
      expect(resolveBillingCycle({ ...input, paidCycles }).access.kind).toBe('REVIEW_REQUIRED')
    }
  })

test('a janela antecipada não aceita datas ambíguas, futuras, meses ausentes ou outro intervalo', () => {
  const input = proof('2026-12-28T12:00:00.000Z', '2027-01-28T02:59:59.000Z')
  const paidCycles = [
    {
      chargeId: 'first',
      period: { startsAt: '2026-12-28T03:00:00.000Z', endsAt: '2027-01-28T03:00:00.000Z' },
    },
  ]
  expect(resolveBillingCycle({ ...input, paidCycles }).access.kind).toBe('VERIFIED_PERIOD')
  for (const replaced of [
    { ...input, observedAt: new Date('2027-01-27T10:00:00Z') },
    ...['2027-01-26', '2027-01-29', '2027-02-27'].map((day) =>
      proof('2026-12-28T12:00:00.000Z', `${day}T12:00:00.000Z`),
    ),
    proof('2026-12-28T12:00:00.000Z', '2027-03-27T12:00:00.000Z', 3),
    ...['2027-01-27', '2027-01-28'].map((day) => ({
      ...input,
      source: {
        ...input.source,
        charges: [
          ...input.source.charges,
          { chargeId: 'other', createdAt: `${day}T12:00:00.000Z` },
        ],
      },
    })),
  ])
    expect(resolveBillingCycle({ ...replaced, paidCycles }).access.kind).toBe('REVIEW_REQUIRED')
})

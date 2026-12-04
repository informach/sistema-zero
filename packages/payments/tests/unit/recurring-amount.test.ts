import { describe, expect, test } from 'bun:test'
import { ValidationError } from '../../src/domain/shared/errors'
import {
  planRecurringAmountChange,
  type RecurringAmountChange,
  RecurringAmountConflictError,
  RecurringAmountUnavailableError,
  readRecurringAmountChanges,
} from '../../src/domain/subscription/recurring-amount'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'

const NOW = new Date('2026-12-04T15:00:00.000Z')

function change(overrides: Partial<RecurringAmountChange> = {}): RecurringAmountChange {
  return {
    key: 'k1',
    consumerId: 'funnel',
    fromCents: '29700',
    toCents: '34690',
    itemName: 'Família + 1 extra',
    state: 'CONFIRMED',
    requestedAt: NOW.toISOString(),
    resolvedAt: NOW.toISOString(),
    knownChargeIds: ['c1'],
    note: null,
    ...overrides,
  }
}

const plan = (changes: RecurringAmountChange[], overrides: Record<string, unknown> = {}) =>
  planRecurringAmountChange(changes, {
    consumerId: 'funnel',
    key: 'k2',
    currentCents: 34_690n,
    toCents: 29_700n,
    itemName: 'Família',
    knownChargeIds: [],
    now: NOW,
    ...overrides,
  })

describe('Histórico do valor recorrente (leitor estrito)', () => {
  test('ausente é vazio; válido volta igual', () => {
    expect(readRecurringAmountChanges(undefined)).toEqual([])
    expect(readRecurringAmountChanges([change()])).toEqual([change()])
  })

  test.each([
    ['não lista', { a: 1 }],
    ['campo a mais', [{ ...change(), extra: true }]],
    ['centavos com zero à esquerda', [change({ toCents: '0100' })]],
    ['pedida com data de resolução', [change({ state: 'REQUESTED' })]],
    ['resolvida sem data', [change({ resolvedAt: null })]],
    ['estado desconhecido', [{ ...change(), state: 'DONE' }]],
    ['data fora do ISO', [change({ requestedAt: '2026-12-04' })]],
    ['chave repetida', [change(), change()]],
    [
      'duas abertas',
      [
        change({ key: 'a', state: 'REQUESTED', resolvedAt: null }),
        change({ key: 'b', state: 'REVIEW' }),
      ],
    ],
  ])('falha fechado: %s', (_name, value) => {
    expect(() => readRecurringAmountChanges(value)).toThrow(ValidationError)
  })
})

describe('Plano de mudança do valor recorrente', () => {
  test('mudança nova nasce pedida; mesmo valor nasce confirmada', () => {
    expect(plan([])).toMatchObject({
      created: true,
      change: { state: 'REQUESTED', fromCents: '34690' },
    })
    expect(plan([], { toCents: 34_690n }).change).toMatchObject({
      state: 'CONFIRMED',
      resolvedAt: NOW.toISOString(),
    })
  })

  test('mesma chave devolve a existente; outro valor é conflito', () => {
    const existing = change({ key: 'k2', toCents: '29700', itemName: 'Família' })
    expect(plan([existing])).toEqual({ change: existing, created: false })
    expect(() => plan([existing], { toCents: 30_000n })).toThrow(RecurringAmountConflictError)
  })

  test('uma aberta segura as outras, inclusive em revisão', () => {
    expect(() => plan([change({ state: 'REVIEW' })])).toThrow(RecurringAmountConflictError)
  })

  test('mínimo da Efí, chave vazia e limite do histórico', () => {
    expect(() => plan([], { toCents: 299n })).toThrow(ValidationError)
    expect(() => plan([], { key: ' ' })).toThrow(ValidationError)
    const full = Array.from({ length: 60 }, (_, index) => change({ key: `h${index}` }))
    expect(() => plan(full)).toThrow(RecurringAmountUnavailableError)
  })
})

describe('Agregado: valor recorrente', () => {
  function active() {
    const subscription = SubscriptionAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(29_700),
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: 'plan-familia',
      intervalMonths: 1,
      idempotencyKey: IdempotencyKey.create(`familia-${crypto.randomUUID()}`),
    })
    subscription.registerProviderSubscription('provider-familia')
    subscription.activate()
    return subscription
  }
  const input = {
    consumerId: 'funnel',
    key: 'k1',
    toCents: 34_690n,
    itemName: 'Família + 1 extra',
    knownChargeIds: [],
  }

  test('confirmar troca o valor esperado; abandonar mantém; a resolvida não muda de novo', () => {
    const subscription = active()
    subscription.requestRecurringAmount(input, NOW)
    expect(subscription.amount.amountInCents).toBe(29_700n)
    expect(subscription.resolveRecurringAmount('k1', 'funnel', 'CONFIRMED', null, NOW)).toBe(true)
    expect(subscription.amount.amountInCents).toBe(34_690n)
    expect(subscription.resolveRecurringAmount('k1', 'funnel', 'ABANDONED', null, NOW)).toBe(false)
    subscription.requestRecurringAmount({ ...input, key: 'k2', toCents: 29_700n }, NOW)
    expect(subscription.resolveRecurringAmount('k2', 'funnel', 'ABANDONED', 'perto', NOW)).toBe(
      true,
    )
    expect(subscription.amount.amountInCents).toBe(34_690n)
  })

  test('outro consumidor e assinatura não ativa recusam a mudança nova', () => {
    expect(() => active().requestRecurringAmount({ ...input, consumerId: 'x' }, NOW)).toThrow(
      ValidationError,
    )
    const pending = SubscriptionAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(29_700),
      card: { brand: 'visa', last4: '4242' },
      providerPlanId: 'plan-familia',
      intervalMonths: 1,
      idempotencyKey: IdempotencyKey.create(`familia-${crypto.randomUUID()}`),
    })
    expect(() => pending.requestRecurringAmount(input, NOW)).toThrow(
      RecurringAmountUnavailableError,
    )
  })

  test('a mudança sobrevive ao snapshot', () => {
    const subscription = active()
    subscription.requestRecurringAmount(input, NOW)
    const restored = SubscriptionAggregate.restore(subscription.toSnapshot())
    expect(restored.recurringAmountChanges).toHaveLength(1)
  })
})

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
    execution: {
      id: crypto.randomUUID(),
      startedAt: NOW.toISOString(),
      outcome: 'ACKNOWLEDGED',
      settledAt: NOW.toISOString(),
    },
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
    const valid = change()
    expect(readRecurringAmountChanges([valid])).toEqual([valid])
  })

  test.each([
    ['não lista', { a: 1 }],
    ['sem execução', [change({ execution: null })]],
    ['ABANDONED sem NOT_SENT', [change({ state: 'ABANDONED' })]],
    [
      'execução em voo com settledAt',
      [
        {
          ...change(),
          state: 'REQUESTED',
          resolvedAt: null,
          execution: {
            id: crypto.randomUUID(),
            startedAt: NOW.toISOString(),
            outcome: 'EXECUTING',
            settledAt: NOW.toISOString(),
          },
        },
      ],
    ],
    [
      'ACK sem settledAt',
      [
        {
          ...change(),
          execution: {
            id: crypto.randomUUID(),
            startedAt: NOW.toISOString(),
            outcome: 'ACKNOWLEDGED',
            settledAt: null,
          },
        },
      ],
    ],
    [
      'UNKNOWN não é confirmação',
      [
        {
          ...change(),
          execution: {
            id: crypto.randomUUID(),
            startedAt: NOW.toISOString(),
            outcome: 'UNKNOWN',
            settledAt: NOW.toISOString(),
          },
        },
      ],
    ],
    [
      'resolução anterior ao ACK',
      [{ ...change(), resolvedAt: new Date(NOW.getTime() - 1).toISOString() }],
    ],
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

  const ACTOR = '00000000-0000-4000-8000-0000000000aa'
  const team = (overrides: Record<string, unknown> = {}) => ({
    ...change({ state: 'TEAM_CONFIRMED', note: 'A cobrança do meio saiu com o valor anterior.' }),
    resolvedBy: ACTOR,
    ...overrides,
  })

  test('resolução da equipe: confirmação exige ACK e restauração exige NOT_SENT', () => {
    expect(readRecurringAmountChanges([team()])[0]?.resolvedBy).toBe(ACTOR)
    const uncertain = team({
      state: 'TEAM_RESTORED',
      execution: {
        id: crypto.randomUUID(),
        startedAt: NOW.toISOString(),
        outcome: 'NOT_SENT',
        settledAt: NOW.toISOString(),
      },
    })
    expect(readRecurringAmountChanges([uncertain])[0]?.state).toBe('TEAM_RESTORED')
  })

  test.each([
    [
      'sem autor',
      (() => {
        const { resolvedBy: _, ...rest } = team()
        return [rest]
      })(),
    ],
    ['autor que não é uuid', [team({ resolvedBy: 'equipe' })]],
    ['sem nota', [team({ note: null })]],
    ['autor fora da resolução da equipe', [{ ...change(), resolvedBy: ACTOR }]],
    [
      'execução NOT_SENT',
      [
        team({
          execution: {
            id: crypto.randomUUID(),
            startedAt: NOW.toISOString(),
            outcome: 'NOT_SENT',
            settledAt: NOW.toISOString(),
          },
        }),
      ],
    ],
    ['sem data de resolução', [team({ resolvedAt: null })]],
  ])('resolução da equipe falha fechado: %s', (_name, value) => {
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
    const executor = crypto.randomUUID()
    subscription.claimRecurringAmountExecution('k1', 'funnel', executor, NOW)
    subscription.settleRecurringAmountExecution('k1', 'funnel', executor, 'ACKNOWLEDGED', null, NOW)
    expect(subscription.resolveRecurringAmount('k1', 'funnel', 'CONFIRMED', null, NOW)).toBe(true)
    expect(subscription.amount.amountInCents).toBe(34_690n)
    expect(subscription.resolveRecurringAmount('k1', 'funnel', 'ABANDONED', null, NOW)).toBe(false)
    subscription.requestRecurringAmount({ ...input, key: 'k2', toCents: 29_700n }, NOW)
    const notSent = crypto.randomUUID()
    subscription.claimRecurringAmountExecution('k2', 'funnel', notSent, NOW)
    expect(
      subscription.settleRecurringAmountExecution(
        'k2',
        'funnel',
        notSent,
        'NOT_SENT',
        'Nenhum PUT foi chamado',
        NOW,
      ),
    ).toBe(true)
    expect(subscription.recurringAmountChanges[1]?.state).toBe('ABANDONED')
    expect(subscription.amount.amountInCents).toBe(34_690n)
  })

  test('FAM40: resolver não fabrica ACK; executor/resultado são imutáveis e UNKNOWN segura revisão', () => {
    const subscription = active(),
      id = crypto.randomUUID()
    subscription.requestRecurringAmount(input, NOW)
    expect(() =>
      subscription.resolveRecurringAmount('k1', 'funnel', 'CONFIRMED', null, NOW),
    ).toThrow(ValidationError)
    expect(subscription.claimRecurringAmountExecution('k1', 'funnel', id, NOW)).toBe(true)
    expect(
      subscription.claimRecurringAmountExecution(
        'k1',
        'funnel',
        crypto.randomUUID(),
        new Date(NOW.getTime() + 86400000),
      ),
    ).toBe(false)
    expect(() =>
      subscription.resolveRecurringAmount('k1', 'funnel', 'CONFIRMED', null, NOW),
    ).toThrow(ValidationError)
    expect(
      subscription.settleRecurringAmountExecution(
        'k1',
        'funnel',
        crypto.randomUUID(),
        'ACKNOWLEDGED',
        null,
        NOW,
      ),
    ).toBe(false)
    expect(
      subscription.settleRecurringAmountExecution(
        'k1',
        'funnel',
        id,
        'UNKNOWN',
        'Rede incerta',
        NOW,
      ),
    ).toBe(true)
    expect(subscription.resolveRecurringAmount('k1', 'funnel', 'CONFIRMED', null, NOW)).toBe(false)
    expect(
      subscription.settleRecurringAmountExecution('k1', 'funnel', id, 'ACKNOWLEDGED', null, NOW),
    ).toBe(false)
    expect(subscription.recurringAmountChanges[0]?.execution?.outcome).toBe('UNKNOWN')
    expect(() => subscription.requestRecurringAmount({ ...input, key: 'k2' }, NOW)).toThrow(
      RecurringAmountConflictError,
    )
    expect(subscription.amount.amountInCents).toBe(29700n)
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

  function inReview(
    cents: bigint = 29_700n,
    proof: 'ACKNOWLEDGED' | 'NOT_SENT' | 'UNKNOWN' = 'ACKNOWLEDGED',
  ) {
    const subscription = active()
    subscription.requestRecurringAmount(
      { ...input, toCents: cents === 29_700n ? 34_690n : cents },
      NOW,
    )
    const executor = crypto.randomUUID()
    subscription.claimRecurringAmountExecution('k1', 'funnel', executor, NOW)
    subscription.settleRecurringAmountExecution(
      'k1',
      'funnel',
      executor,
      proof,
      'Rede incerta',
      NOW,
    )
    if (proof === 'ACKNOWLEDGED')
      subscription.resolveRecurringAmount('k1', 'funnel', 'REVIEW', 'Charge changed after ACK', NOW)
    if (proof === 'NOT_SENT') {
      const snapshot = subscription.toSnapshot()
      return SubscriptionAggregate.restore({
        ...snapshot,
        metadata: {
          ...snapshot.metadata,
          recurringAmountChanges: subscription.recurringAmountChanges.map((change) => ({
            ...change,
            state: 'REVIEW',
          })),
        },
      })
    }
    return subscription
  }
  const LATER = new Date(NOW.getTime() + 60_000)
  const teamInput = {
    key: 'k1',
    consumerId: 'funnel',
    actorId: '00000000-0000-4000-8000-0000000000aa',
    note: '  Conferido na Efí: cobra o valor novo.  ',
  }

  test('equipe confirma a revisão: o valor novo passa a valer, com autor e nota', () => {
    const subscription = inReview()
    expect(
      subscription.resolveRecurringAmountByTeam({ ...teamInput, outcome: 'TEAM_CONFIRMED' }, LATER),
    ).toBe(true)
    expect(subscription.amount.amountInCents).toBe(34_690n)
    const [resolved] = SubscriptionAggregate.restore(
      subscription.toSnapshot(),
    ).recurringAmountChanges
    expect(resolved).toMatchObject({
      state: 'TEAM_CONFIRMED',
      resolvedBy: teamInput.actorId,
      note: 'Conferido na Efí: cobra o valor novo.',
      resolvedAt: LATER.toISOString(),
    })
    // Repetir é a mesma coisa; a outra resolução é conflito.
    expect(
      subscription.resolveRecurringAmountByTeam({ ...teamInput, outcome: 'TEAM_CONFIRMED' }, LATER),
    ).toBe(false)
    expect(() =>
      subscription.resolveRecurringAmountByTeam({ ...teamInput, outcome: 'TEAM_RESTORED' }, LATER),
    ).toThrow(RecurringAmountConflictError)
    // Fechada, a revisão deixa de segurar a próxima mudança.
    subscription.requestRecurringAmount({ ...input, key: 'k2', toCents: 29_700n }, LATER)
    expect(subscription.recurringAmountChanges[1]?.state).toBe('REQUESTED')
  })

  test('equipe não conclui UNKNOWN, nem confirma nem restaura por coincidência do valor', () => {
    const subscription = inReview(29_700n, 'UNKNOWN')
    for (const outcome of ['TEAM_CONFIRMED', 'TEAM_RESTORED'] as const) {
      expect(() =>
        subscription.resolveRecurringAmountByTeam({ ...teamInput, outcome }, LATER),
      ).toThrow(RecurringAmountConflictError)
    }
    expect(subscription.recurringAmountChanges[0]?.state).toBe('REVIEW')
    expect(subscription.amount.amountInCents).toBe(29_700n)
  })

  test('equipe mantém o valor anterior: o agregado não muda de valor', () => {
    const subscription = inReview(29_700n, 'NOT_SENT')
    expect(
      subscription.resolveRecurringAmountByTeam({ ...teamInput, outcome: 'TEAM_RESTORED' }, LATER),
    ).toBe(true)
    expect(subscription.amount.amountInCents).toBe(29_700n)
    expect(subscription.recurringAmountChanges[0]?.state).toBe('TEAM_RESTORED')
  })

  test('equipe só fecha revisão, com relógio coerente e o valor anterior ainda esperado', () => {
    const requested = active()
    requested.requestRecurringAmount(input, NOW)
    expect(() =>
      requested.resolveRecurringAmountByTeam({ ...teamInput, outcome: 'TEAM_CONFIRMED' }, LATER),
    ).toThrow(RecurringAmountConflictError)
    expect(() =>
      inReview().resolveRecurringAmountByTeam(
        { ...teamInput, key: 'outra', outcome: 'TEAM_CONFIRMED' },
        LATER,
      ),
    ).toThrow(ValidationError)
    expect(() =>
      inReview().resolveRecurringAmountByTeam(
        { ...teamInput, outcome: 'TEAM_CONFIRMED' },
        new Date(NOW.getTime() - 1),
      ),
    ).toThrow(ValidationError)
    expect(() =>
      inReview().resolveRecurringAmountByTeam(
        { ...teamInput, actorId: 'equipe', outcome: 'TEAM_CONFIRMED' },
        LATER,
      ),
    ).toThrow(ValidationError)
    const moved = inReview()
    const snapshot = moved.toSnapshot()
    const changed = SubscriptionAggregate.restore({ ...snapshot, amountInCents: 31_000n })
    expect(() =>
      changed.resolveRecurringAmountByTeam({ ...teamInput, outcome: 'TEAM_CONFIRMED' }, LATER),
    ).toThrow(RecurringAmountConflictError)
  })

  test('a mudança sobrevive ao snapshot', () => {
    const subscription = active()
    subscription.requestRecurringAmount(input, NOW)
    const restored = SubscriptionAggregate.restore(subscription.toSnapshot())
    expect(restored.recurringAmountChanges).toHaveLength(1)
  })
})

import { describe, expect, test } from 'bun:test'
import { RecurringAmountReviewDetailSchema } from '@sistemazero/core/commerce/family-order'
import { RecurringAmountService } from '../../src/application/subscription/recurring-amount.service'
import { RecurringAmountReviewService } from '../../src/application/subscription/recurring-amount-review.service'
import {
  RecurringAmountConflictError,
  RecurringAmountUnavailableError,
} from '../../src/domain/subscription/recurring-amount'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { SubscriptionNotFoundError } from '../../src/domain/subscription/subscription.errors'
import { Customer } from '../../src/domain/value-objects/customer'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { ConcurrencyConflictError } from '../../src/infrastructure/persistence/drizzle/concurrency.error'
import { FakePixGateway, InMemorySubscriptionRepository, silentLogger } from '../fakes/in-memory'
import { InMemorySubscriptionOperationRepository } from '../fakes/subscription-operation-repository'

// A equipe fecha a mudança de mensalidade que o Payments pôs em revisão (proposta Família).

const PROVIDER = 'provider-familia'
const NOW = new Date('2026-12-04T15:00:00.000Z')
const LATER = new Date('2026-12-05T10:00:00.000Z')
const ACTOR = '00000000-0000-4000-8000-0000000000aa'
const KEY = 'extra:pedido-1:entra'
const join = { key: KEY, amountCents: 34_690, itemName: 'Família + 1 extra' }
const errorOf = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )

/** Uma assinatura com a mudança em REVIEW por chamada incerta (o PUT falhou sem resposta). */
async function setup() {
  const subscriptions = new InMemorySubscriptionRepository()
  const gateway = new FakePixGateway()
  gateway.subscriptionPlanIds.set(PROVIDER, 'plan-familia')
  gateway.planIntervals.set('plan-familia', 1)
  gateway.recurringAmounts.set(PROVIDER, 29_700n)
  gateway.subscriptionNextExecution = '2026-12-20'
  gateway.setSubscriptionCharges(PROVIDER, [
    { chargeId: 'charge-1', status: 'PAID', createdAt: new Date('2026-11-20T12:00:00.000Z') },
  ])
  const subscription = SubscriptionAggregate.create({
    consumerId: 'funnel',
    amount: Money.fromCents(29_700),
    card: { brand: 'visa', last4: '4242' },
    providerPlanId: 'plan-familia',
    intervalMonths: 1,
    idempotencyKey: IdempotencyKey.create(`familia-${crypto.randomUUID()}`),
    customer: Customer.create({
      name: 'Pessoa Teste',
      email: 'pessoa@example.com',
      document: '52998224725',
    }),
  })
  subscription.registerProviderSubscription(PROVIDER)
  subscription.activate()
  await subscriptions.save(subscription)
  const amounts = new RecurringAmountService(
    subscriptions,
    new InMemorySubscriptionOperationRepository(),
    gateway,
    silentLogger,
    () => NOW,
  )
  gateway.failUpdateSubscriptionAmount = true
  expect((await amounts.request('funnel', subscription.id, join)).state).toBe('review')
  gateway.failUpdateSubscriptionAmount = false
  const query = { listSubscriptionIdsInReview: async () => [subscription.id] }
  const review = new RecurringAmountReviewService(
    query,
    subscriptions,
    gateway,
    silentLogger,
    () => LATER,
  )
  return { subscriptions, gateway, review, amounts, query, id: subscription.id }
}

const resolution = (resolution: 'new_amount' | 'previous_amount') => ({
  consumerId: 'funnel',
  key: KEY,
  resolution,
  note: 'Conferido na Efí: a cobrança de dezembro sai com este valor.',
})

describe('Fila da equipe: mensalidade em revisão', () => {
  test('lista a mudança em revisão com o valor atual e o motivo', async () => {
    const f = await setup()
    const { items } = await f.review.list()
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({
      subscriptionId: f.id,
      key: KEY,
      fromCents: 29_700,
      toCents: 34_690,
      currentCents: 29_700,
      subscriptionStatus: 'ACTIVE',
      customerEmail: 'pessoa@example.com',
    })
    expect(items[0]?.note).toBeTruthy()
  })

  test('a lista ignora id que já não tem revisão ou não existe', async () => {
    const f = await setup()
    f.query.listSubscriptionIdsInReview = async () => [crypto.randomUUID(), f.id]
    expect((await f.review.list()).items).toHaveLength(1)
    await f.review.resolve(ACTOR, f.id, resolution('previous_amount'))
    expect((await f.review.list()).items).toHaveLength(0)
  })

  test('o detalhe lê a Efí agora e diz qual resolução ela permite', async () => {
    const f = await setup()
    f.gateway.setSubscriptionCharges(PROVIDER, [
      { chargeId: 'charge-1', status: 'PAID', createdAt: new Date('2026-11-20T12:00:00.000Z') },
      { chargeId: 'charge-meio', status: 'PENDING', createdAt: LATER },
    ])
    const detail = await f.review.detail(f.id)
    expect(RecurringAmountReviewDetailSchema.safeParse(detail).success).toBe(true)
    expect(detail.provider).toMatchObject({ amountCents: 29_700, nextExecution: '2026-12-20' })
    expect(detail.provider?.newCharges.map((charge) => charge.chargeId)).toEqual(['charge-meio'])
    expect(detail).toMatchObject({ canConfirm: false, canRestore: true })
    f.gateway.recurringAmounts.set(PROVIDER, 34_690n)
    expect(await f.review.detail(f.id)).toMatchObject({ canConfirm: true, canRestore: false })
    f.gateway.recurringAmounts.set(PROVIDER, 50_000n)
    expect(await f.review.detail(f.id)).toMatchObject({ canConfirm: false, canRestore: false })
  })

  test('Efí fora: detalhe sem leitura, sem nenhuma resolução permitida', async () => {
    const f = await setup()
    f.gateway.getSubscription = async () => {
      throw new Error('Efí fora')
    }
    expect(await f.review.detail(f.id)).toMatchObject({
      provider: null,
      canConfirm: false,
      canRestore: false,
    })
    expect(
      await errorOf(f.review.resolve(ACTOR, f.id, resolution('previous_amount'))),
    ).toBeInstanceOf(RecurringAmountUnavailableError)
  })

  test('confirma o valor novo só quando a Efí já cobra o novo', async () => {
    const f = await setup()
    expect(await errorOf(f.review.resolve(ACTOR, f.id, resolution('new_amount')))).toBeInstanceOf(
      RecurringAmountConflictError,
    )
    f.gateway.recurringAmounts.set(PROVIDER, 34_690n)
    const done = await f.review.resolve(ACTOR, f.id, resolution('new_amount'))
    expect(done.change.currentCents).toBe(34_690)
    const stored = await f.subscriptions.findById(f.id)
    expect(stored?.amount.amountInCents).toBe(34_690n)
    expect(stored?.recurringAmountChanges[0]).toMatchObject({
      state: 'TEAM_CONFIRMED',
      resolvedBy: ACTOR,
      resolvedAt: LATER.toISOString(),
    })
    // O funil lê `confirmed` pela mesma chave, sem nova chamada à Efí.
    expect((await f.amounts.request('funnel', f.id, join)).state).toBe('confirmed')
  })

  test('mantém o valor anterior só quando a Efí cobra o anterior; o funil lê abandoned', async () => {
    const f = await setup()
    f.gateway.recurringAmounts.set(PROVIDER, 34_690n)
    expect(
      await errorOf(f.review.resolve(ACTOR, f.id, resolution('previous_amount'))),
    ).toBeInstanceOf(RecurringAmountConflictError)
    f.gateway.recurringAmounts.set(PROVIDER, 29_700n)
    await f.review.resolve(ACTOR, f.id, resolution('previous_amount'))
    const stored = await f.subscriptions.findById(f.id)
    expect(stored?.amount.amountInCents).toBe(29_700n)
    expect(stored?.recurringAmountChanges[0]?.state).toBe('TEAM_RESTORED')
    expect((await f.amounts.request('funnel', f.id, join)).state).toBe('abandoned')
  })

  test('repetir a mesma resolução não lê a Efí; a outra é conflito', async () => {
    const f = await setup()
    await f.review.resolve(ACTOR, f.id, resolution('previous_amount'))
    let reads = 0
    const get = f.gateway.getSubscription.bind(f.gateway)
    f.gateway.getSubscription = async (id) => {
      reads++
      return get(id)
    }
    const again = await f.review.resolve(ACTOR, f.id, resolution('previous_amount'))
    expect(again).toMatchObject({ provider: null, canConfirm: false, canRestore: false })
    expect(reads).toBe(0)
    expect(await errorOf(f.review.resolve(ACTOR, f.id, resolution('new_amount')))).toBeInstanceOf(
      RecurringAmountConflictError,
    )
  })

  test('chave desconhecida, assinatura ausente e detalhe sem revisão', async () => {
    const f = await setup()
    expect(
      await errorOf(f.review.resolve(ACTOR, f.id, { ...resolution('new_amount'), key: 'outra' })),
    ).toBeInstanceOf(RecurringAmountConflictError)
    expect(
      await errorOf(f.review.resolve(ACTOR, crypto.randomUUID(), resolution('new_amount'))),
    ).toBeInstanceOf(SubscriptionNotFoundError)
    await f.review.resolve(ACTOR, f.id, resolution('previous_amount'))
    expect(await errorOf(f.review.detail(f.id))).toBeInstanceOf(RecurringAmountConflictError)
  })

  test('gravação concorrente vira conflito; nada muda de valor', async () => {
    const f = await setup()
    f.subscriptions.save = async (subscription) => {
      throw new ConcurrencyConflictError(subscription.id)
    }
    expect(
      await errorOf(f.review.resolve(ACTOR, f.id, resolution('previous_amount'))),
    ).toBeInstanceOf(RecurringAmountConflictError)
    expect((await f.subscriptions.findById(f.id))?.recurringAmountChanges[0]?.state).toBe('REVIEW')
  })

  test('o valor recorrente mudou por outro caminho depois da leitura: conflito', async () => {
    const f = await setup()
    f.gateway.recurringAmounts.set(PROVIDER, 34_690n)
    const get = f.gateway.getSubscription.bind(f.gateway)
    f.gateway.getSubscription = async (id) => {
      const source = await get(id)
      const stored = f.subscriptions.byId.get(f.id)
      if (stored)
        f.subscriptions.byId.set(
          f.id,
          SubscriptionAggregate.restore({ ...stored.toSnapshot(), amountInCents: 31_000n }),
        )
      return source
    }
    expect(await errorOf(f.review.resolve(ACTOR, f.id, resolution('new_amount')))).toBeInstanceOf(
      RecurringAmountConflictError,
    )
  })
})

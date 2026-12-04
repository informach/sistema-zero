import { describe, expect, test } from 'bun:test'
import { RecurringAmountService } from '../../src/application/subscription/recurring-amount.service'
import {
  RecurringAmountConflictError,
  RecurringAmountUnavailableError,
} from '../../src/domain/subscription/recurring-amount'
import { SubscriptionAggregate } from '../../src/domain/subscription/subscription.aggregate'
import { SubscriptionNotFoundError } from '../../src/domain/subscription/subscription.errors'
import type { SubscriptionOperationRepository } from '../../src/domain/subscription/subscription-operation'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { FakePixGateway, InMemorySubscriptionRepository, silentLogger } from '../fakes/in-memory'
import { InMemorySubscriptionOperationRepository } from '../fakes/subscription-operation-repository'

const PROVIDER = 'provider-familia'
const NOW = new Date('2026-12-04T15:00:00.000Z')

class CountingGateway extends FakePixGateway {
  updates = 0
  /** Simula a Efí gerando uma cobrança enquanto a mudança acontece. */
  chargeDuringUpdate = false
  override async updateSubscriptionAmount(id: string, amount: Money): Promise<void> {
    this.updates++
    if (this.chargeDuringUpdate)
      this.setSubscriptionCharges(id, [
        ...(this.chargesBySubscriptionId.get(id) ?? []),
        { chargeId: 'charge-surpresa', status: 'PENDING', createdAt: NOW },
      ])
    return super.updateSubscriptionAmount(id, amount)
  }
}

async function setup(
  options: { operations?: SubscriptionOperationRepository; providerCents?: bigint } = {},
) {
  const subscriptions = new InMemorySubscriptionRepository()
  const gateway = new CountingGateway()
  gateway.subscriptionPlanIds.set(PROVIDER, 'plan-familia')
  gateway.planIntervals.set('plan-familia', 1)
  gateway.recurringAmounts.set(PROVIDER, options.providerCents ?? 29_700n)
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
  })
  subscription.registerProviderSubscription(PROVIDER)
  subscription.activate()
  await subscriptions.save(subscription)
  let now = NOW
  const service = new RecurringAmountService(
    subscriptions,
    options.operations ?? new InMemorySubscriptionOperationRepository(),
    gateway,
    silentLogger,
    () => now,
  )
  return {
    subscriptions,
    gateway,
    service,
    id: subscription.id,
    setNow: (value: Date) => {
      now = value
    },
  }
}

const join = { key: 'extra:pedido-1:entra', amountCents: 34_690, itemName: 'Família + 1 extra' }
const errorOf = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )

describe('Valor recorrente da base mensal (extra entra na mensalidade)', () => {
  test('FAM40: W1 em voo não é confirmado pelo replay nem libera C2 para ser sobrescrito', async () => {
    const f = await setup(),
      update = f.gateway.updateSubscriptionAmount.bind(f.gateway)
    const entered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    let first = true
    f.gateway.updateSubscriptionAmount = async (id, amount) => {
      if (first) {
        first = false
        entered.resolve()
        await release.promise
      }
      return update(id, amount)
    }
    const old = f.service.request('funnel', f.id, join)
    try {
      await entered.promise
      expect((await f.service.request('funnel', f.id, join)).state).toBe('requested')
      expect(f.gateway.updates).toBe(0)
      expect(
        await errorOf(
          f.service.request('funnel', f.id, { ...join, key: 'next', amountCents: 39680 }),
        ),
      ).toBeInstanceOf(RecurringAmountConflictError)
    } finally {
      release.resolve()
      await old
    }
    expect((await old).state).toBe('confirmed')
    expect(
      (await f.service.request('funnel', f.id, { ...join, key: 'next', amountCents: 39680 })).state,
    ).toBe('confirmed')
    expect(f.gateway.recurringAmounts.get(PROVIDER)).toBe(39680n)
    expect(f.gateway.updates).toBe(2)
  })

  test('disputa da mesma chave com outro valor devolve conflito em vez de aceite do vencedor', async () => {
    const f = await setup()
    const save = f.subscriptions.save.bind(f.subscriptions)
    const initialVersion = (await f.subscriptions.findById(f.id))!.version
    let count = 0,
      release!: () => void
    const ready = new Promise<void>((resolve) => {
      release = resolve
    })
    f.subscriptions.save = async (subscription) => {
      if (
        subscription.version === initialVersion &&
        subscription.recurringAmountChanges.length === 1
      ) {
        if (++count === 2) release()
        await ready
      }
      await save(subscription)
    }
    const results = await Promise.allSettled(
      [join, { ...join, amountCents: 39_680 }].map((command) =>
        f.service.request('funnel', f.id, command),
      ),
    )
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const refused = results.find((r) => r.status === 'rejected')
    expect(refused?.status === 'rejected' ? refused.reason : null).toBeInstanceOf(
      RecurringAmountConflictError,
    )
    expect(f.gateway.updates).toBe(1)
  })

  test('troca os itens na Efí, confirma pela consulta e muda o valor esperado das renovações', async () => {
    const { service, gateway, subscriptions, id } = await setup()
    const receipt = await service.request('funnel', id, join)
    expect(receipt).toMatchObject({
      subscriptionId: id,
      key: join.key,
      previousCents: 29_700,
      amountCents: 34_690,
      state: 'confirmed',
      currentCents: 34_690,
    })
    expect(receipt.resolvedAt).not.toBeNull()
    expect(gateway.recurringAmounts.get(PROVIDER)).toBe(34_690n)
    const saved = await subscriptions.findById(id)
    expect(saved?.amount.amountInCents).toBe(34_690n)
    // Renovação nova é conferida contra o valor novo.
    expect(saved?.chargeAmount('charge-2').amountInCents).toBe(34_690n)
  })

  test('repetir a chave devolve o mesmo recibo sem tocar a Efí de novo; outro valor na chave é conflito', async () => {
    const { service, gateway, id } = await setup()
    await service.request('funnel', id, join)
    const again = await service.request('funnel', id, join)
    expect(again.state).toBe('confirmed')
    expect(gateway.updates).toBe(1)
    expect(
      await errorOf(service.request('funnel', id, { ...join, amountCents: 39_680 })),
    ).toBeInstanceOf(RecurringAmountConflictError)
    expect(
      await errorOf(service.request('funnel', id, { ...join, itemName: 'Outro nome' })),
    ).toBeInstanceOf(RecurringAmountConflictError)
  })

  test('sair da mensalidade volta o valor; mesmo valor nasce confirmado sem chamar a Efí', async () => {
    const { service, gateway, id } = await setup()
    await service.request('funnel', id, join)
    const leave = await service.request('funnel', id, {
      key: 'extra:pedido-1:sai',
      amountCents: 29_700,
      itemName: 'Família',
    })
    expect(leave).toMatchObject({ state: 'confirmed', previousCents: 34_690, currentCents: 29_700 })
    const same = await service.request('funnel', id, {
      key: 'extra:pedido-2:nada',
      amountCents: 29_700,
      itemName: 'Família',
    })
    expect(same.state).toBe('confirmed')
    expect(gateway.updates).toBe(2)
  })

  test('assinatura de outro consumidor responde como inexistente', async () => {
    const { service, gateway, id } = await setup()
    expect(await errorOf(service.request('outro', id, join))).toBeInstanceOf(
      SubscriptionNotFoundError,
    )
    expect(gateway.updates).toBe(0)
  })

  test.each([
    [
      'próxima cobrança amanhã',
      (g: CountingGateway) => (g.subscriptionNextExecution = '2026-12-05'),
    ],
    [
      'sem próxima cobrança conhecida',
      (g: CountingGateway) => (g.subscriptionNextExecution = undefined),
    ],
    [
      'cobrança em aberto',
      (g: CountingGateway) =>
        g.setSubscriptionCharges(PROVIDER, [{ chargeId: 'c', status: 'PENDING', createdAt: NOW }]),
    ],
    [
      'última cobrança recusada',
      (g: CountingGateway) =>
        g.setSubscriptionCharges(PROVIDER, [
          { chargeId: 'a', status: 'PAID', createdAt: new Date('2026-10-20T12:00:00.000Z') },
          { chargeId: 'b', status: 'FAILED', createdAt: new Date('2026-11-20T12:00:00.000Z') },
        ]),
    ],
    ['assinatura cancelada na Efí', (g: CountingGateway) => (g.subscriptionStatus = 'CANCELED')],
  ])('recusa sem gravar nada: %s', async (_name, arrange) => {
    const { service, gateway, subscriptions, id } = await setup()
    arrange(gateway)
    expect(await errorOf(service.request('funnel', id, join))).toBeInstanceOf(
      RecurringAmountUnavailableError,
    )
    const saved = await subscriptions.findById(id)
    expect(saved?.recurringAmountChanges).toEqual([])
    expect(saved?.amount.amountInCents).toBe(29_700n)
    expect(gateway.updates).toBe(0)
  })

  test('recusa quando a Efí já mostra outro valor recorrente', async () => {
    const { service, gateway, id } = await setup({ providerCents: 31_000n })
    expect(await errorOf(service.request('funnel', id, join))).toBeInstanceOf(
      RecurringAmountUnavailableError,
    )
    expect(gateway.updates).toBe(0)
  })

  test('recusa com troca de cartão, nova tentativa ou cancelamento em andamento', async () => {
    const operations = new InMemorySubscriptionOperationRepository()
    operations.findActiveForSubscription = async () =>
      ({ id: 'op' }) as Awaited<
        ReturnType<SubscriptionOperationRepository['findActiveForSubscription']>
      >
    const { service, gateway, id } = await setup({ operations })
    expect(await errorOf(service.request('funnel', id, join))).toBeInstanceOf(
      RecurringAmountUnavailableError,
    )
    expect(gateway.updates).toBe(0)
  })

  test('FAM40: rede incerta não reenvia, não confirma por preço observado e não abandona por tempo', async () => {
    const f = await setup()
    f.gateway.failUpdateSubscriptionAmount = true
    const unknown = await f.service.request('funnel', f.id, join)
    expect(unknown).toMatchObject({ state: 'review', currentCents: 29700 })
    expect(
      (await f.subscriptions.findById(f.id))?.recurringAmountChanges[0]?.execution?.outcome,
    ).toBe('UNKNOWN')
    f.gateway.failUpdateSubscriptionAmount = false
    f.gateway.recurringAmounts.set(PROVIDER, 34690n)
    f.setNow(new Date('2026-12-19T15:00:00.000Z'))
    expect((await f.service.request('funnel', f.id, join)).state).toBe('review')
    expect(
      await errorOf(f.service.request('funnel', f.id, { ...join, key: 'next' })),
    ).toBeInstanceOf(RecurringAmountConflictError)
    expect(f.gateway.updates).toBe(1)
  })

  test('FAM40: ACK persistido com resposta local perdida usa só GET no replay', async () => {
    const f = await setup(),
      save = f.subscriptions.save.bind(f.subscriptions)
    let lost = true
    f.subscriptions.save = async (subscription) => {
      await save(subscription)
      if (lost && subscription.recurringAmountChanges[0]?.execution?.outcome === 'ACKNOWLEDGED') {
        lost = false
        throw new Error('ACK local perdido depois do commit')
      }
    }
    const error = await errorOf(f.service.request('funnel', f.id, join))
    expect(error instanceof Error && error.message).toBe('ACK local perdido depois do commit')
    expect(
      (await f.subscriptions.findById(f.id))?.recurringAmountChanges[0]?.execution?.outcome,
    ).toBe('ACKNOWLEDGED')
    expect((await f.service.request('funnel', f.id, join)).state).toBe('confirmed')
    expect(f.gateway.updates).toBe(1)
  })

  test('FAM40: ACK positivo com GET antigo só observa, sem segundo PUT nem abandono', async () => {
    const f = await setup(),
      get = f.gateway.getSubscription.bind(f.gateway)
    let stale = true
    f.gateway.getSubscription = async (id) => {
      const source = await get(id)
      return stale && f.gateway.updates > 0 && source.configurationSource
        ? {
            ...source,
            configurationSource: { ...source.configurationSource, amountInCents: 29700n },
          }
        : source
    }
    expect((await f.service.request('funnel', f.id, join)).state).toBe('requested')
    f.setNow(new Date('2026-12-19T15:00:00.000Z'))
    expect((await f.service.request('funnel', f.id, join)).state).toBe('requested')
    expect(f.gateway.updates).toBe(1)
    stale = false
    expect((await f.service.request('funnel', f.id, join)).state).toBe('confirmed')
    expect(f.gateway.updates).toBe(1)
  })

  test('FAM40: orçamento original expirado na fonte fresh prova NOT_SENT antes PUT', async () => {
    const f = await setup(),
      get = f.gateway.getSubscription.bind(f.gateway)
    let reads = 0
    f.gateway.getSubscription = async (id) => {
      const source = await get(id)
      if (++reads === 2) f.setNow(new Date(NOW.getTime() + 30000))
      return source
    }
    expect((await f.service.request('funnel', f.id, join)).state).toBe('abandoned')
    expect(f.gateway.updates).toBe(0)
    expect(
      (await f.subscriptions.findById(f.id))?.recurringAmountChanges[0]?.execution?.outcome,
    ).toBe('NOT_SENT')
  })

  test('FAM40: cancelamento surgido antes do PUT é visto na releitura sem lock durante rede', async () => {
    const f = await setup(),
      get = f.gateway.getSubscription.bind(f.gateway)
    let reads = 0
    f.gateway.getSubscription = async (id) => {
      const source = await get(id)
      if (++reads === 2) {
        const changed = await f.subscriptions.findById(f.id)
        if (!changed) throw new Error('Assinatura ausente')
        changed.requestCancellation({ origin: 'CONSUMER', actorId: 'sintetico' }, NOW)
        await f.subscriptions.save(changed)
      }
      return source
    }
    expect((await f.service.request('funnel', f.id, join)).state).toBe('abandoned')
    expect(f.gateway.updates).toBe(0)
  })

  test('cobrança nova no meio da mudança vai para a equipe e segura novas mudanças', async () => {
    const { service, gateway, subscriptions, id } = await setup()
    gateway.chargeDuringUpdate = true
    const review = await service.request('funnel', id, join)
    expect(review).toMatchObject({ state: 'review', currentCents: 29_700 })
    expect((await subscriptions.findById(id))?.recurringAmountChanges[0]?.note).toContain(
      'cobrança nova',
    )
    gateway.chargeDuringUpdate = false
    expect(
      await errorOf(service.request('funnel', id, { ...join, key: 'extra:pedido-2:entra' })),
    ).toBeInstanceOf(RecurringAmountConflictError)
    // A repetição da chave só lê o estado registrado.
    expect((await service.request('funnel', id, join)).state).toBe('review')
  })

  test('valor recorrente divergente na reconciliação vai para revisão', async () => {
    const { service, gateway, id } = await setup()
    const update = gateway.updateSubscriptionAmount.bind(gateway)
    gateway.updateSubscriptionAmount = async (id, amount) => {
      await update(id, amount)
      gateway.recurringAmounts.set(PROVIDER, 50000n)
    }
    expect((await service.request('funnel', id, join)).state).toBe('review')
  })
})

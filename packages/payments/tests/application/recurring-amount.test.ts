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

  test('falha na Efí deixa a mudança pedida; repetir a chave conclui sem duplicar', async () => {
    const { service, gateway, subscriptions, id } = await setup()
    gateway.failUpdateSubscriptionAmount = true
    const pending = await service.request('funnel', id, join)
    expect(pending).toMatchObject({ state: 'requested', currentCents: 29_700, resolvedAt: null })
    expect((await subscriptions.findById(id))?.amount.amountInCents).toBe(29_700n)
    // Outra mudança espera a primeira terminar.
    expect(
      await errorOf(
        service.request('funnel', id, {
          key: 'outra',
          amountCents: 39_680,
          itemName: 'Família + 2',
        }),
      ),
    ).toBeInstanceOf(RecurringAmountConflictError)
    gateway.failUpdateSubscriptionAmount = false
    const done = await service.request('funnel', id, join)
    expect(done).toMatchObject({ state: 'confirmed', currentCents: 34_690 })
  })

  test('resposta perdida: a Efí aplicou e a repetição só confirma pela consulta', async () => {
    const { service, gateway, id } = await setup()
    gateway.failUpdateSubscriptionAmount = true
    await service.request('funnel', id, join)
    gateway.recurringAmounts.set(PROVIDER, 34_690n)
    const done = await service.request('funnel', id, join)
    expect(done.state).toBe('confirmed')
  })

  test('pedida e não aplicada até a véspera da cobrança: abandona e mantém o valor anterior', async () => {
    const { service, gateway, subscriptions, id, setNow } = await setup()
    gateway.failUpdateSubscriptionAmount = true
    await service.request('funnel', id, join)
    setNow(new Date('2026-12-19T15:00:00.000Z'))
    const abandoned = await service.request('funnel', id, join)
    expect(abandoned).toMatchObject({ state: 'abandoned', currentCents: 29_700 })
    expect((await subscriptions.findById(id))?.amount.amountInCents).toBe(29_700n)
    // Encerrada, libera uma nova mudança depois da cobrança.
    setNow(NOW)
    gateway.failUpdateSubscriptionAmount = false
    const next = await service.request('funnel', id, { ...join, key: 'extra:pedido-1:entra-2' })
    expect(next.state).toBe('confirmed')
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
    gateway.failUpdateSubscriptionAmount = true
    await service.request('funnel', id, join)
    gateway.recurringAmounts.set(PROVIDER, 50_000n)
    expect((await service.request('funnel', id, join)).state).toBe('review')
  })
})

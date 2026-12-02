import { expect, test } from 'bun:test'
import { CreateSubscriptionService } from '../../src/application/create-subscription/create-subscription.service'
import { FirstChargeSetupService } from '../../src/application/create-subscription/first-charge-setup.service'
import { HandleSubscriptionNotificationService } from '../../src/application/handle-subscription-notification/handle-subscription-notification.service'
import { SubscriptionActivationRejectedError } from '../../src/domain/subscription/activation-rejected.error'
import { FirstChargeSetupWorker } from '../../src/infrastructure/workers/first-charge-setup-worker'
import {
  FakePixGateway,
  InMemoryIdempotencyStore,
  InMemoryPaymentRepository,
  InMemorySubscriptionPlanRegistry,
  InMemorySubscriptionRepository,
  InMemoryWebhookInbox,
  silentLogger,
} from '../fakes/in-memory'

function fixture(intervalMonths = 1) {
  const subscriptions = new InMemorySubscriptionRepository(),
    payments = new InMemoryPaymentRepository(),
    gateway = new FakePixGateway()
  const cycles = new HandleSubscriptionNotificationService(
    subscriptions,
    payments,
    gateway,
    new InMemoryWebhookInbox(),
    silentLogger,
  )
  let now = new Date()
  const setup = new FirstChargeSetupService(
    subscriptions,
    payments,
    gateway,
    cycles,
    silentLogger,
    () => now,
  )
  const service = new CreateSubscriptionService(
    subscriptions,
    payments,
    new InMemorySubscriptionPlanRegistry(),
    gateway,
    new InMemoryIdempotencyStore(),
    { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
    silentLogger,
    setup,
  )
  const command = {
    consumerId: 'funnel',
    idempotencyKey: crypto.randomUUID(),
    requestHash: 'same-request',
    amountInCents: intervalMonths === 1 ? 9700 : 97000,
    firstChargeAmountInCents: intervalMonths === 1 ? 4850 : 48500,
    intervalMonths,
    card: { token: 'ephemeral-token-never-store', brand: 'visa', last4: '4242' },
    metadata: { couponCode: 'FIRST50', leadId: 'lead' },
    customer: {
      name: 'Teste',
      email: 'teste@example.test',
      document: '52998224725',
      phone: '11999998888',
      birth: '1990-05-10',
      address: {
        street: 'Rua A',
        number: '100',
        neighborhood: 'Centro',
        zipcode: '01001000',
        city: 'São Paulo',
        state: 'SP',
      },
    },
  }
  return {
    subscriptions,
    payments,
    gateway,
    cycles,
    setup,
    service,
    command,
    advance() {
      now = new Date(Date.now() + 86_400_001)
    },
  }
}

test('HTTP400/422 da ativação conserva a assinatura preparada e não prova encerramento', async () => {
  const f = fixture()
  f.gateway.subscriptionStatus = 'PENDING'
  f.gateway.firstChargeStatus = 'PENDING'
  f.gateway.cardStatus = 'PENDING'
  f.gateway.activateCardSubscription = async () => {
    throw new SubscriptionActivationRejectedError()
  }
  const view = await f.service.execute(f.command)
  expect(view.status).toBe('PENDING')
  expect(f.gateway.canceledSubscriptionIds).toEqual([])
  expect((await f.subscriptions.findById(view.id))?.firstChargePricing?.renewalPriceConfirmed).toBe(
    false,
  )
  expect((await f.service.execute(f.command)).id).toBe(view.id)
  expect(f.gateway.preparationCount).toBe(1)
})

for (const interval of [1, 12])
  test(`${interval} meses: desconto só na cobrança identificada, renovação integral sem resgatar cupom novamente`, async () => {
    const f = fixture(interval),
      view = await f.service.execute(f.command)
    const sub = await f.subscriptions.findById(view.id)
    expect(sub?.firstChargePricing?.renewalPriceConfirmed).toBe(true)
    expect(view.amountInCents).toBe(String(f.command.amountInCents))
    expect(view.firstPayment?.status).toBe('PAID')
    const first = await f.payments.findById(view.firstPayment!.id)
    expect(first?.amount.amountInCents).toBe(BigInt(f.command.firstChargeAmountInCents))
    expect(first?.metadata.couponCode).toBe('FIRST50')
    expect(
      JSON.stringify(sub?.toSnapshot(), (_, v) => (typeof v === 'bigint' ? v.toString() : v)),
    ).not.toContain('ephemeral-token')
    expect(f.gateway.recurringAmounts.get(view.providerSubscriptionId!)).toBe(
      BigInt(f.command.amountInCents),
    )
    f.gateway.setCycleChargeAmount('renewal-full', BigInt(f.command.amountInCents))
    await f.cycles.handleCycle({
      subscriptionId: view.providerSubscriptionId!,
      chargeId: 'renewal-full',
    })
    const renewal = await f.payments.findByProviderPaymentId('EFI', 'renewal-full')
    expect(renewal?.amount.amountInCents).toBe(BigInt(f.command.amountInCents))
    expect(renewal?.metadata.couponCode).toBeUndefined()
    f.gateway.setCycleChargeAmount('wrong-renewal', BigInt(f.command.firstChargeAmountInCents))
    await f.cycles.handleCycle({
      subscriptionId: view.providerSubscriptionId!,
      chargeId: 'wrong-renewal',
    })
    expect(await f.payments.findByProviderPaymentId('EFI', 'wrong-renewal')).toBeNull()
    expect((await f.service.execute(f.command)).id).toBe(view.id)
    expect(f.gateway.preparationCount).toBe(1)
    expect(f.gateway.activationCount).toBe(1)
  })

test('resposta perdida e atualização indisponível deixam trabalho durável, sem outro POST de cobrança', async () => {
  const f = fixture()
  f.gateway.failSubscriptionCreate = true
  f.gateway.failUpdateSubscriptionAmount = true
  const view = await f.service.execute(f.command)
  expect(view.firstPayment).toBeTruthy()
  expect((await f.subscriptions.findById(view.id))?.firstChargePricing?.renewalPriceConfirmed).toBe(
    false,
  )
  f.gateway.failUpdateSubscriptionAmount = false
  const worker = new FirstChargeSetupWorker(f.subscriptions, f.setup, silentLogger)
  await worker.tick()
  expect((await f.subscriptions.findById(view.id))?.firstChargePricing?.renewalPriceConfirmed).toBe(
    true,
  )
  await worker.tick()
  expect(f.gateway.activationCount).toBe(1)
  expect(f.payments.byId.size).toBe(1)
})

test('falha persistente de configuração conserva pagamento e exige tratamento sem cancelar por prazo', async () => {
  const f = fixture()
  f.gateway.failUpdateSubscriptionAmount = true
  const view = await f.service.execute(f.command)
  f.advance()
  await expect(f.setup.resume(view.id)).rejects.toThrow()
  expect((await f.subscriptions.findById(view.id))?.status).toBe('ACTIVE')
  expect((await f.payments.findById(view.firstPayment!.id))?.status).toBe('PAID')
  expect(f.gateway.canceledSubscriptionIds).toEqual([])
  expect((await f.subscriptions.findById(view.id))?.firstChargePricing?.renewalPriceConfirmed).toBe(
    false,
  )
})

test('valor inválido é recusado antes de plano, assinatura ou pagamento', async () => {
  const f = fixture()
  for (const firstChargeAmountInCents of [0, 299, 9700, 10000, 400.5])
    await expect(f.service.execute({ ...f.command, firstChargeAmountInCents })).rejects.toThrow(
      'primeira cobrança',
    )
  expect(f.gateway.planCreatedCount).toBe(0)
  expect(f.subscriptions.byId.size).toBe(0)
})

test('primeira cobrança recusada conserva a recorrência e a mesma identidade recuperável', async () => {
  const f = fixture()
  f.gateway.cardStatus = 'FAILED'
  const view = await f.service.execute(f.command)
  expect(view.firstPayment?.status).toBe('FAILED')
  expect(view.status).toBe('ACTIVE')
  expect(f.gateway.canceledSubscriptionIds).toEqual([])
  f.advance()
  await f.setup.resume(view.id)
  expect(f.gateway.canceledSubscriptionIds).toEqual([])
  expect((await f.service.execute(f.command)).firstPayment?.id).toBe(view.firstPayment?.id)
  expect(f.gateway.preparationCount).toBe(1)
  expect(f.gateway.activationCount).toBe(1)
})

test('primeira cobrança em análise mantém reconciliação durável até a aprovação', async () => {
  const f = fixture()
  f.gateway.cardStatus = 'PENDING'
  const view = await f.service.execute(f.command)
  expect(view.firstPayment?.status).toBe('PENDING')
  expect((await f.subscriptions.findById(view.id))?.firstChargePricing?.renewalPriceConfirmed).toBe(
    false,
  )
  expect(f.gateway.recurringAmounts.get(view.providerSubscriptionId!)).toBe(9700n)
  f.gateway.cardStatus = 'PAID'
  await f.setup.resume(view.id)
  expect((await f.subscriptions.findById(view.id))?.firstChargePricing?.renewalPriceConfirmed).toBe(
    true,
  )
  expect((await f.payments.findById(view.firstPayment!.id))?.status).toBe('PAID')
})

test('PENDING além de24h permanece durável e captura tardia não reativa POST nem duplica recebimento', async () => {
  const f = fixture()
  f.gateway.cardStatus = 'PENDING'
  const view = await f.service.execute(f.command)
  f.advance()
  await f.setup.resume(view.id)
  expect((await f.subscriptions.findById(view.id))?.status).toBe('ACTIVE')
  expect(f.gateway.canceledSubscriptionIds).toEqual([])
  f.gateway.cardStatus = 'PAID'
  await f.setup.resume(view.id)
  await f.setup.resume(view.id)
  expect(f.payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
  expect(f.gateway.preparationCount).toBe(1)
  expect(f.gateway.activationCount).toBe(1)
})

test('PUT de preço aplicado com ACK perdido é confirmado por GET sem cancelamento ou nova ativação', async () => {
  const f = fixture()
  const update = f.gateway.updateSubscriptionAmount.bind(f.gateway)
  let calls = 0
  f.gateway.updateSubscriptionAmount = async (id, amount) => {
    calls++
    await update(id, amount)
    throw new Error('Synthetic lost update response')
  }
  const view = await f.service.execute(f.command)
  expect((await f.subscriptions.findById(view.id))?.firstChargePricing?.renewalPriceConfirmed).toBe(
    true,
  )
  expect(f.gateway.canceledSubscriptionIds).toEqual([])
  expect(calls).toBe(1)
  expect(f.gateway.activationCount).toBe(1)
})

test('pedido explícito de cancelamento permanece com o executor e autor originais', async () => {
  const f = fixture()
  f.gateway.cardStatus = 'PENDING'
  const view = await f.service.execute(f.command)
  const parent = await f.subscriptions.findById(view.id)
  if (!parent) throw new Error('Fixture inexistente')
  parent.requestCancellation({ origin: 'ADMIN', actorId: 'qa-admin' })
  await f.subscriptions.save(parent)
  const before = parent.cancellationRecord
  f.advance()
  await f.setup.resume(view.id)
  expect((await f.subscriptions.findById(view.id))?.cancellationRecord).toEqual(before)
  expect(f.gateway.canceledSubscriptionIds).toEqual([])
})

test('configuração indisponível não bloqueia recibo pago nem cria cancelamento', async () => {
  const f = fixture()
  f.gateway.getSubscription = async () => {
    throw new Error('Synthetic configuration unavailable')
  }
  const view = await f.service.execute(f.command)
  expect(view.firstPayment?.status).toBe('PAID')
  expect(f.payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
  expect(f.gateway.canceledSubscriptionIds).toEqual([])
  expect((await f.subscriptions.findById(view.id))?.firstChargePricing?.renewalPriceConfirmed).toBe(
    false,
  )
})

test('cancelamento administrativo durante PUT preserva autoria e impede confirmação do setup', async () => {
  const f = fixture()
  const update = f.gateway.updateSubscriptionAmount.bind(f.gateway)
  f.gateway.updateSubscriptionAmount = async (id, amount) => {
    await update(id, amount)
    const parent = [...f.subscriptions.byId.values()].find(
      (item) => item.providerSubscriptionId === id,
    )
    if (!parent) throw new Error('Fixture inexistente')
    const fresh = await f.subscriptions.findById(parent.id)
    if (!fresh) throw new Error('Fixture inexistente')
    fresh.requestCancellation({ origin: 'ADMIN', actorId: 'qa-during-put' })
    await f.subscriptions.save(fresh)
  }
  const result = await f.service.execute(f.command)
  const parent = await f.subscriptions.findById(result.id)
  expect(parent?.cancellationRecord?.actorId).toBe('qa-during-put')
  expect(parent?.cancellationRecord?.origin).toBe('ADMIN')
  expect(parent?.firstChargePricing?.renewalPriceConfirmed).toBe(false)
  expect(f.gateway.canceledSubscriptionIds).toEqual([])
  expect(f.gateway.activationCount).toBe(1)
})

test.each([
  'absent',
  'foreign',
  'no-price',
] as const)('projeção de configuração %s não permite confirmar preço ou cancelar', async (kind) => {
  const f = fixture()
  const read = f.gateway.getSubscription.bind(f.gateway)
  f.gateway.getSubscription = async (id) => {
    const source = await read(id)
    if (kind === 'absent' || !source.configurationSource)
      return { ...source, configurationSource: undefined }
    return {
      ...source,
      configurationSource: {
        ...source.configurationSource,
        ...(kind === 'foreign'
          ? { providerSubscriptionId: 'another' }
          : { amountInCents: undefined }),
      },
    }
  }
  const view = await f.service.execute(f.command)
  f.advance()
  await expect(f.setup.resume(view.id)).rejects.toThrow()
  expect((await f.subscriptions.findById(view.id))?.firstChargePricing?.renewalPriceConfirmed).toBe(
    false,
  )
  expect(f.gateway.canceledSubscriptionIds).toEqual([])
  expect(f.gateway.recurringAmounts.get(view.providerSubscriptionId ?? '')).toBe(4850n)
})

test('encerramento factual após PUT é observado sem fabricar pedido ou repetir cancelamento', async () => {
  const f = fixture()
  const update = f.gateway.updateSubscriptionAmount.bind(f.gateway)
  f.gateway.updateSubscriptionAmount = async (id, amount) => {
    await update(id, amount)
    f.gateway.subscriptionStatus = 'CANCELED'
  }
  const view = await f.service.execute(f.command)
  expect(view.status).toBe('CANCELED')
  expect(view.firstPayment?.status).toBe('PAID')
  expect((await f.subscriptions.findById(view.id))?.cancellationRecord?.origin).toBe('EXTERNAL')
  expect(f.gateway.canceledSubscriptionIds).toEqual([])
})

import { beforeEach, describe, expect, test } from 'bun:test'
import type { CreateSubscriptionCommand } from '../../src/application/create-subscription/create-subscription.command'
import { CreateSubscriptionService } from '../../src/application/create-subscription/create-subscription.service'
import { HandleSubscriptionNotificationService } from '../../src/application/handle-subscription-notification/handle-subscription-notification.service'
import type { Logger } from '../../src/infrastructure/logging/logger'
import { SubscriptionReconciliationWorker } from '../../src/infrastructure/workers/subscription-reconciliation-worker'
import {
  FakePixGateway,
  InMemoryIdempotencyStore,
  InMemoryPaymentRepository,
  InMemorySubscriptionPlanRegistry,
  InMemorySubscriptionRepository,
  InMemoryWebhookInbox,
  silentLogger,
} from '../fakes/in-memory'
import { InMemorySubscriptionBillingRepository } from '../fakes/subscription-billing-repository'

const customer = {
  name: 'João da Silva',
  email: 'joao@example.com',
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
}

const command: CreateSubscriptionCommand = {
  consumerId: 'sys-a',
  idempotencyKey: 'idem-sub-rec-0001',
  requestHash: 'hash-A',
  amountInCents: 9700,
  intervalMonths: 1,
  card: { token: 'paytok-abc', brand: 'visa', last4: '4242' },
  customer,
}

/** Logger espião: os testes afirmam o NÍVEL, não só a mensagem. */
function spyLogger(): { logger: Logger; logs: Array<{ level: string; msg: string }> } {
  const logs: Array<{ level: string; msg: string }> = []
  const push = (level: string) => (msg: string) => {
    logs.push({ level, msg })
  }
  return {
    logs,
    logger: {
      debug: push('debug'),
      info: push('info'),
      warn: push('warn'),
      error: push('error'),
    } as unknown as Logger,
  }
}

describe('SubscriptionReconciliationWorker', () => {
  let subscriptions: InMemorySubscriptionRepository
  let payments: InMemoryPaymentRepository
  let gateway: FakePixGateway
  let inbox: InMemoryWebhookInbox
  let cycles: HandleSubscriptionNotificationService
  let providerSubscriptionId: string

  beforeEach(async () => {
    payments = new InMemoryPaymentRepository()
    subscriptions = new InMemorySubscriptionRepository(payments)
    gateway = new FakePixGateway()
    inbox = new InMemoryWebhookInbox()
    // A assinatura nasce ACTIVE com a 1ª cobrança paga (é o que o one-step faz).
    gateway.firstChargeStatus = 'PAID'
    const created = await new CreateSubscriptionService(
      subscriptions,
      payments,
      new InMemorySubscriptionPlanRegistry(),
      gateway,
      new InMemoryIdempotencyStore(),
      { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
      silentLogger,
    ).execute(command)
    const stored = await subscriptions.findById(created.id)
    providerSubscriptionId = stored?.providerSubscriptionId ?? ''
    // These recurring invoices come from the fixture's configured provider history/read model.
    const read = gateway.getCardCharge.bind(gateway)
    gateway.observeCreatedCharge = async ({ id }) => {
      const charge = await read(id)
      return {
        providerPaymentId: charge.providerPaymentId,
        localReference: null,
        method: 'CREDIT_CARD',
        currency: 'BRL',
        amountInCents: charge.amountInCents,
        status: charge.status,
        paidAt: charge.paidAt ?? null,
        failureReason: charge.failureReason,
      }
    }
    cycles = new HandleSubscriptionNotificationService(
      subscriptions,
      payments,
      gateway,
      inbox,
      silentLogger,
    )
  })

  const newWorker = (
    logger: Logger = silentLogger,
    billing = new InMemorySubscriptionBillingRepository(),
  ) =>
    new SubscriptionReconciliationWorker(
      subscriptions,
      payments,
      gateway,
      cycles,
      logger,
      billing,
      {
        intervalMs: 1000,
        batchSize: 10,
        concurrency: 2,
      },
    )

  test('projeta o calendário da mesma consulta de origem sem nova ida ao provedor', async () => {
    const before = gateway.listedSubscriptionIds.length
    gateway.subscriptionNextExecution = '2026-11-16'
    const billing = new InMemorySubscriptionBillingRepository()
    await newWorker(silentLogger, billing).tick()
    expect(billing.observations.size).toBe(1)
    expect([...billing.observations.values()][0]?.nextExecution).toBe('2026-11-16')
    expect(gateway.listedSubscriptionIds.length - before).toBe(1)
  })

  test('falha de projeção do calendário não bloqueia dinheiro já recebido', async () => {
    class FailingProjection extends InMemorySubscriptionBillingRepository {
      override async recordSchedule() {
        throw new Error('QA projection unavailable')
      }
    }
    gateway.setCycleChargeAmount('qa-paid', 9700n)
    gateway.setSubscriptionCharges(providerSubscriptionId, [
      { chargeId: 'qa-paid', status: 'PAID' },
    ])
    const { logger, logs } = spyLogger()
    await newWorker(logger, new FailingProjection()).tick()
    expect((await payments.findByProviderPaymentId(gateway.provider, 'qa-paid'))?.status).toBe(
      'PAID',
    )
    expect(
      logs.some((item) => item.msg === 'subscription.reconcile.schedule_projection_failed'),
    ).toBe(true)
  })

  test('⭐ registra o ciclo PAGO que nunca virou linha (o furo do incidente)', async () => {
    // A Efí conhece uma 2ª cobrança paga; nós não temos linha dela — é exatamente
    // o estado em que o assinante pagou e ficou sem acesso.
    const ciclo = 'charge-agosto'
    gateway.setCycleChargeAmount(ciclo, 9700n)
    gateway.setSubscriptionCharges(providerSubscriptionId, [
      { chargeId: 'charge-julho', status: 'PAID' },
      { chargeId: ciclo, status: 'PAID' },
    ])
    expect(await payments.findByProviderPaymentId(gateway.provider, ciclo)).toBeNull()

    const { logger, logs } = spyLogger()
    await newWorker(logger).tick()

    const registrado = await payments.findByProviderPaymentId(gateway.provider, ciclo)
    expect(registrado?.status).toBe('PAID')
    // ⚠️ ERROR de propósito: a recuperação prova que a notificação se perdeu.
    expect(
      logs.some((l) => l.level === 'error' && l.msg === 'subscription.reconcile.cycle_recovered'),
    ).toBe(true)
  })

  test('recupera pagamento confirmado de ciclo local recusado, mesmo sem webhook novo', async () => {
    const chargeId = 'declined-then-paid'
    gateway.setCycleChargeAmount(chargeId, 9700n)
    gateway.cardStatus = 'FAILED'
    await cycles.handleCycle({ subscriptionId: providerSubscriptionId, chargeId })
    const original = await payments.findByProviderPaymentId('EFI', chargeId)
    gateway.cardStatus = 'PAID'
    gateway.setSubscriptionCharges(providerSubscriptionId, [{ chargeId, status: 'PAID' }])
    await newWorker().tick()
    const recovered = await payments.findByProviderPaymentId('EFI', chargeId)
    expect(recovered?.id).toBe(original?.id)
    expect(recovered?.status).toBe('PAID')
    expect(
      payments.outbox.filter(
        (event) => event.eventName === 'payment.paid' && event.aggregateId === original?.id,
      ),
    ).toHaveLength(1)
  })

  test('a 2ª varredura não duplica nada (dedupe do inbox + linha já existente)', async () => {
    const ciclo = 'charge-agosto'
    gateway.setCycleChargeAmount(ciclo, 9700n)
    gateway.setSubscriptionCharges(providerSubscriptionId, [{ chargeId: ciclo, status: 'PAID' }])
    const worker = newWorker()
    await worker.tick()
    const antes = payments.byId.size

    const { logger, logs } = spyLogger()
    await newWorker(logger).tick()

    expect(payments.byId.size).toBe(antes)
    expect(logs.filter((l) => l.msg === 'subscription.reconcile.cycle_recovered')).toHaveLength(0)
  })

  test('assinatura em dia não gera nada, e cobrança NÃO paga é ignorada', async () => {
    gateway.setSubscriptionCharges(providerSubscriptionId, [
      { chargeId: 'charge-falhou', status: 'FAILED' },
      { chargeId: 'charge-esperando', status: 'PENDING' },
    ])
    const antes = payments.byId.size

    const { logger, logs } = spyLogger()
    await newWorker(logger).tick()

    expect(payments.byId.size).toBe(antes)
    expect(logs.filter((l) => l.level === 'error')).toHaveLength(0)
  })

  test('falha numa assinatura não impede as outras (isolamento por item)', async () => {
    // Uma 2ª assinatura, cuja consulta de histórico explode.
    const outra = await new CreateSubscriptionService(
      subscriptions,
      payments,
      new InMemorySubscriptionPlanRegistry(),
      gateway,
      new InMemoryIdempotencyStore(),
      { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
      silentLogger,
    ).execute({ ...command, idempotencyKey: 'idem-sub-rec-0002', requestHash: 'hash-B' })
    const outraStored = await subscriptions.findById(outra.id)
    gateway.failListChargesIds.add(outraStored?.providerSubscriptionId ?? '')

    const ciclo = 'charge-agosto'
    gateway.setCycleChargeAmount(ciclo, 9700n)
    gateway.setSubscriptionCharges(providerSubscriptionId, [{ chargeId: ciclo, status: 'PAID' }])

    const { logger, logs } = spyLogger()
    await newWorker(logger).tick()

    // A boa passou...
    expect((await payments.findByProviderPaymentId(gateway.provider, ciclo))?.status).toBe('PAID')
    // ...e a ruim reclamou sozinha, sem derrubar o tick.
    expect(logs.some((l) => l.msg === 'subscription.reconcile.item_failed')).toBe(true)
    expect(logs.some((l) => l.msg === 'subscription.reconcile.tick_failed')).toBe(false)
  })

  test('⚠️ ciclo RECUSADO (valor divergente) não pode virar alerta de recuperação', async () => {
    // O `handleCycle` recusa por divergência de valor e NÃO cria linha. Sem
    // conferir o resultado, a varredura gritava "recuperei" a cada 6h para
    // sempre — alerta mentiroso e recorrente, justo no caso que pede olho humano.
    const ciclo = 'charge-divergente'
    gateway.setCycleChargeAmount(ciclo, 12345n) // ≠ 9700 da assinatura
    gateway.setSubscriptionCharges(providerSubscriptionId, [{ chargeId: ciclo, status: 'PAID' }])

    const { logger, logs } = spyLogger()
    await newWorker(logger).tick()

    expect(await payments.findByProviderPaymentId(gateway.provider, ciclo)).toBeNull()
    expect(logs.some((l) => l.msg === 'subscription.reconcile.cycle_recovered')).toBe(false)
  })

  test('assinatura CANCELADA fica fora da varredura', async () => {
    const stored = await subscriptions.findById([...subscriptions.byId.keys()][0] ?? '')
    if (!stored) throw new Error('assinatura esperada')
    stored.cancel()
    await subscriptions.save(stored)
    // Valor semeado de propósito: sem isso o guard de divergência de valor barraria
    // o ciclo antes do filtro de status, e o teste passaria por acidente (foi o que
    // aconteceu na 1ª versão — a reversão do filtro não o derrubava).
    gateway.setCycleChargeAmount('charge-agosto', 9700n)
    gateway.setSubscriptionCharges(providerSubscriptionId, [
      { chargeId: 'charge-agosto', status: 'PAID' },
    ])

    await newWorker().tick()

    expect(await payments.findByProviderPaymentId(gateway.provider, 'charge-agosto')).toBeNull()
  })

  test('dois lotes consecutivos alcançam todas as assinaturas, sem fome das posteriores', async () => {
    for (let i = 2; i <= 4; i += 1) {
      await new CreateSubscriptionService(
        subscriptions,
        payments,
        new InMemorySubscriptionPlanRegistry(),
        gateway,
        new InMemoryIdempotencyStore(),
        { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
        silentLogger,
      ).execute({
        ...command,
        idempotencyKey: `idem-sub-rec-000${i}`,
        requestHash: `hash-${i}`,
      })
    }
    const worker = new SubscriptionReconciliationWorker(
      subscriptions,
      payments,
      gateway,
      cycles,
      silentLogger,
      new InMemorySubscriptionBillingRepository(),
      { intervalMs: 1000, batchSize: 2, concurrency: 2 },
    )

    await worker.tick()
    await worker.tick()

    expect(new Set(gateway.listedSubscriptionIds).size).toBe(4)
  })

  test('stop aguarda o tick ativo mesmo quando uma segunda chamada é coalescida', async () => {
    const enteredGateway = Promise.withResolvers<void>()
    const releaseGateway = Promise.withResolvers<void>()
    class BlockingGateway extends FakePixGateway {
      override async listSubscriptionCharges() {
        enteredGateway.resolve()
        await releaseGateway.promise
        return []
      }
    }
    const blockingGateway = new BlockingGateway()
    const worker = new SubscriptionReconciliationWorker(
      subscriptions,
      payments,
      blockingGateway,
      cycles,
      silentLogger,
      new InMemorySubscriptionBillingRepository(),
      { intervalMs: 1000, batchSize: 10, concurrency: 1 },
    )

    const firstTick = worker.tick()
    await enteredGateway.promise
    const overlappingTick = worker.tick()
    let stopped = false
    const stopping = worker.stop().then(() => {
      stopped = true
    })
    await Promise.resolve()
    expect(stopped).toBe(false)

    releaseGateway.resolve()
    await Promise.all([firstTick, overlappingTick, stopping])
    expect(stopped).toBe(true)
  })

  test('⭐ start() varre JÁ no boot, sem esperar o intervalo', async () => {
    // ⚠️⚠️ Sem esta volta inicial a rede não existe na prática: o intervalo é de 6h
    // e cada deploy zera o relógio. Medido em produção — a varredura ficou NUNCA.
    // O teste não usa timer falso: o `start()` dispara de forma síncrona e o
    // `stop()` drena pelo `inFlight`, então basta parar e olhar o efeito.
    const ciclo = 'charge-no-boot'
    gateway.setCycleChargeAmount(ciclo, 9700n)
    gateway.setSubscriptionCharges(providerSubscriptionId, [{ chargeId: ciclo, status: 'PAID' }])

    const worker = newWorker()
    worker.start()
    await worker.stop() // drena a volta do boot

    expect((await payments.findByProviderPaymentId(gateway.provider, ciclo))?.status).toBe('PAID')
  })
})

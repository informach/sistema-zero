import { beforeEach, describe, expect, test } from 'bun:test'
import { CancelSubscriptionService } from '../../src/application/cancel-subscription/cancel-subscription.service'
import type { CreateSubscriptionCommand } from '../../src/application/create-subscription/create-subscription.command'
import { CreateSubscriptionService } from '../../src/application/create-subscription/create-subscription.service'
import { GetSubscriptionService } from '../../src/application/get-subscription/get-subscription.service'
import { HandleSubscriptionNotificationService } from '../../src/application/handle-subscription-notification/handle-subscription-notification.service'
import {
  IdempotencyConflictError,
  IdempotencyInFlightError,
} from '../../src/domain/payment/payment.errors'
import { ProviderCreationEvidenceError } from '../../src/domain/ports/provider-creation-observation'
import { ValidationError } from '../../src/domain/shared/errors'
import { SubscriptionDataIncompleteError } from '../../src/domain/subscription/subscription.errors'
import { ReconciliationWorker } from '../../src/infrastructure/workers/reconciliation-worker'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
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
import { InMemorySubscriptionOperationRepository } from '../fakes/subscription-operation-repository'

const customer = {
  name: 'João da Silva',
  email: 'joao@example.com',
  document: '52998224725', // CPF válido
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

const baseCommand: CreateSubscriptionCommand = {
  consumerId: 'sys-a',
  idempotencyKey: 'idem-sub-0001',
  requestHash: 'hash-A',
  amountInCents: 1000,
  intervalMonths: 1,
  card: { token: 'paytok-abc', brand: 'visa', last4: '4242' },
  customer,
}

function buildService(deps: {
  subscriptions: InMemorySubscriptionRepository
  payments: InMemoryPaymentRepository
  planRegistry: InMemorySubscriptionPlanRegistry
  gateway: FakePixGateway
  idempotency?: InMemoryIdempotencyStore
}) {
  return new CreateSubscriptionService(
    deps.subscriptions,
    deps.payments,
    deps.planRegistry,
    deps.gateway,
    deps.idempotency ?? new InMemoryIdempotencyStore(),
    { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
    silentLogger,
  )
}

describe('CreateSubscriptionService', () => {
  let subscriptions: InMemorySubscriptionRepository
  let payments: InMemoryPaymentRepository
  let planRegistry: InMemorySubscriptionPlanRegistry
  let gateway: FakePixGateway

  beforeEach(() => {
    payments = new InMemoryPaymentRepository()
    subscriptions = new InMemorySubscriptionRepository(payments)
    planRegistry = new InMemorySubscriptionPlanRegistry()
    gateway = new FakePixGateway()
  })

  test('normal subscription already has a durable execution before the provider call', async () => {
    const observations: unknown[] = []
    const create = gateway.createCardSubscription.bind(gateway)
    gateway.createCardSubscription = async (input) => {
      const stored = await subscriptions.findById(input.subscriptionId)
      observations.push({ status: stored?.status, creation: stored?.providerCreation?.state })
      return create(input)
    }
    const view = await buildService({ subscriptions, payments, planRegistry, gateway }).execute(
      baseCommand,
    )
    expect(observations).toEqual([{ status: 'PENDING', creation: 'EXECUTING' }])
    const stored = (await subscriptions.findById(view.id))!,
      first = view.firstPayment ? await payments.findById(view.firstPayment.id) : null
    expect(first).not.toBeNull()
    if (!first) throw new Error('Expected the owned initial payment')
    expect(stored.initialProviderPaymentId).toBe(first?.providerPaymentId)
    expect(stored.initialPaymentId).toBe(first?.id)
  })

  test('normal creation cannot count a paid first cycle when the provider reports another amount', async () => {
    const create = gateway.createCardSubscription.bind(gateway)
    gateway.createCardSubscription = async (input) => {
      const result = await create(input)
      if (!result.firstChargeId) throw new Error('Missing first provider charge')
      gateway.creationChargeObservations.set(result.firstChargeId, {
        providerPaymentId: result.firstChargeId,
        localReference: input.subscriptionId,
        method: 'CREDIT_CARD',
        currency: 'BRL',
        amountInCents: 1n,
        status: 'PAID',
        paidAt: new Date(),
      })
      return result
    }
    const view = await buildService({ subscriptions, payments, planRegistry, gateway }).execute(
      baseCommand,
    )
    expect(view.cyclesCompleted).toBe(0)
    expect([...payments.byId.values()].some((payment) => payment.status === 'PAID')).toBe(false)
    expect(payments.outbox.some((event) => event.eventName === 'payment.paid')).toBe(false)
  })

  test('failure after native parent commit resumes the exact initial child without another POST', async () => {
    const save = payments.save.bind(payments),
      create = gateway.createCardSubscription.bind(gateway)
    let posts = 0,
      fail = true
    gateway.createCardSubscription = async (input) => {
      posts++
      return create(input)
    }
    payments.save = async (payment) => {
      if (fail && payment.isNew && payment.subscriptionId) {
        fail = false
        const parent = await subscriptions.findById(payment.subscriptionId)
        expect(parent?.initialProviderPaymentId).toBe(payment.providerPaymentId)
        expect(parent?.initialPaymentId).toBeNull()
        throw new Error('Controlled child persistence failure')
      }
      return save(payment)
    }
    const service = buildService({ subscriptions, payments, planRegistry, gateway }),
      view = await service.execute(baseCommand),
      parent = (await subscriptions.findById(view.id))!
    expect(posts).toBe(1)
    expect(parent.initialPaymentId).toBe(view.firstPayment?.id ?? 'missing-initial-capture')
    expect(payments.byId.size).toBe(1)
    // A durable parent also survives expiration of the generic HTTP receipt cache.
    const replay = await buildService({ subscriptions, payments, planRegistry, gateway }).execute(
      baseCommand,
    )
    expect(replay.firstPayment?.id).toBe(view.firstPayment?.id)
    expect(posts).toBe(1)
    expect(payments.byId.size).toBe(1)
  })

  test('a later notification recovers the known initial child without promoting the later capture', async () => {
    const save = payments.save.bind(payments),
      create = gateway.createCardSubscription.bind(gateway)
    let posts = 0
    gateway.createCardSubscription = async (input) => {
      posts++
      return create(input)
    }
    payments.save = async (payment) => {
      if (payment.isNew && payment.subscriptionId) throw new Error('Controlled persistence outage')
      return save(payment)
    }
    let failure: unknown
    try {
      await buildService({ subscriptions, payments, planRegistry, gateway }).execute(baseCommand)
    } catch (error) {
      failure = error
    }
    expect(failure).toBeInstanceOf(Error)
    const parent = (await subscriptions.findByIdempotencyKey(
      baseCommand.consumerId,
      baseCommand.idempotencyKey,
    ))!
    expect(parent.initialProviderPaymentId).not.toBeNull()
    expect(parent.initialPaymentId).toBeNull()
    payments.save = save
    const laterId = `later-${crypto.randomUUID()}`,
      paidAt = new Date()
    gateway.creationChargeObservations.set(laterId, {
      providerPaymentId: laterId,
      localReference: parent.id,
      method: 'CREDIT_CARD',
      currency: 'BRL',
      amountInCents: 1000n,
      status: 'PAID',
      paidAt,
    })
    gateway.setCycleChargeAmount(laterId, 1000n)
    await new HandleSubscriptionNotificationService(
      subscriptions,
      payments,
      gateway,
      new InMemoryWebhookInbox(),
      silentLogger,
    ).handleCycle({ subscriptionId: parent.providerSubscriptionId!, chargeId: laterId })
    const stored = (await subscriptions.findById(parent.id))!,
      initial = stored.initialPaymentId ? await payments.findById(stored.initialPaymentId) : null,
      later = await payments.findByProviderPaymentId(gateway.provider, laterId)
    expect(initial?.providerPaymentId).toBe(parent.initialProviderPaymentId)
    expect(initial?.status).toBe('PENDING')
    expect(later?.status).toBe('PAID')
    expect(stored.initialPaymentId).not.toBe(later?.id)
    expect(stored.cyclesCompleted).toBe(1)
    expect(posts).toBe(1)
  })

  test('a manually marked first subscription charge retains review without confirming a paid cycle', async () => {
    const create = gateway.createCardSubscription.bind(gateway)
    gateway.createCardSubscription = async (input) => {
      const result = await create(input)
      gateway.creationChargeObservations.set('391', {
        providerPaymentId: '391',
        localReference: input.subscriptionId,
        method: 'CREDIT_CARD',
        currency: 'BRL',
        amountInCents: input.amount.amountInCents,
        status: 'PAID',
        paidAt: null,
        reviewReason: 'MANUAL_SETTLEMENT',
      })
      return { ...result, firstChargeId: '391' }
    }
    const view = await buildService({ subscriptions, payments, planRegistry, gateway }).execute(
      baseCommand,
    )
    const child = await payments.findByProviderPaymentId('EFI', '391')
    expect(child?.status).toBe('PENDING')
    expect(child?.providerFinancialReview?.occurrences[0]?.reason).toBe('MANUAL_SETTLEMENT')
    expect(view.cyclesCompleted).toBe(0)
    expect(payments.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(0)
  })

  test('normal creation does not invent a first capture timestamp when the source omits it', async () => {
    const create = gateway.createCardSubscription.bind(gateway)
    gateway.createCardSubscription = async (input) => {
      const result = await create(input)
      if (!result.firstChargeId) throw new Error('Missing first provider charge')
      gateway.creationChargeObservations.set(result.firstChargeId, {
        providerPaymentId: result.firstChargeId,
        localReference: input.subscriptionId,
        method: 'CREDIT_CARD',
        currency: 'BRL',
        amountInCents: input.amount.amountInCents,
        status: 'PAID',
        paidAt: null,
      })
      return result
    }
    const view = await buildService({ subscriptions, payments, planRegistry, gateway }).execute(
      baseCommand,
    )
    expect(view.cyclesCompleted).toBe(0)
    expect([...payments.byId.values()].some((payment) => payment.status === 'PAID')).toBe(false)
    const child = [...payments.byId.values()][0]
    if (!child?.providerPaymentId || !view.providerSubscriptionId)
      throw new Error('Missing durable first charge')
    const cycles = new HandleSubscriptionNotificationService(
      subscriptions,
      payments,
      gateway,
      new InMemoryWebhookInbox(),
      silentLogger,
    )
    await expect(
      cycles.handleCycle({
        subscriptionId: view.providerSubscriptionId,
        chargeId: child.providerPaymentId,
      }),
    ).rejects.toBeInstanceOf(ProviderCreationEvidenceError)
    const providerSubscriptionId = view.providerSubscriptionId
    let reconciled = 0
    await new ReconciliationWorker(payments, gateway, silentLogger, {
      intervalMs: 1000,
      batchSize: 10,
      staleAfterMs: 0,
      reconcileSubscriptionPayment: async (payment) => {
        reconciled++
        if (!payment.providerPaymentId) throw new Error('Missing external charge')
        await cycles.handleCycle({
          subscriptionId: providerSubscriptionId,
          chargeId: payment.providerPaymentId,
        })
      },
    }).tick()
    expect(reconciled).toBe(1)
    expect((await payments.findById(child.id))?.status).toBe('PENDING')
  })

  test('a lost subscription response cannot create another subscription after the HTTP lease expires', async () => {
    const idempotency = new InMemoryIdempotencyStore()
    const service = buildService({ subscriptions, payments, planRegistry, gateway, idempotency })
    const create = gateway.createCardSubscription.bind(gateway)
    gateway.createCardSubscription = async (input) => {
      await create(input)
      throw new Error('Controlled lost subscription response')
    }
    await service.execute(baseCommand).catch(() => {})
    idempotency.clockSkewMs = 121_000
    await service.execute(baseCommand).catch(() => {})
    expect(gateway.subscriptionCreatedCount).toBe(1)
    expect(subscriptions.byId.size).toBe(1)
  })

  test('pending initial charge is reconciled through the canonical handler and counts its real cycle once', async () => {
    gateway.firstChargeStatus = 'PENDING'
    gateway.subscriptionStatus = 'PENDING'
    const view = await buildService({ subscriptions, payments, planRegistry, gateway }).execute(
      baseCommand,
    )
    const child = [...payments.byId.values()][0]
    if (!child?.providerPaymentId || !view.providerSubscriptionId)
      throw new Error('Missing first charge identity')
    const providerSubscriptionId = view.providerSubscriptionId
    gateway.creationChargeObservations.set(child.providerPaymentId, {
      providerPaymentId: child.providerPaymentId,
      localReference: view.id,
      method: 'CREDIT_CARD',
      currency: 'BRL',
      amountInCents: 1000n,
      status: 'PAID',
      paidAt: new Date(),
    })
    const cycles = new HandleSubscriptionNotificationService(
      subscriptions,
      payments,
      gateway,
      new InMemoryWebhookInbox(),
      silentLogger,
    )
    const worker = new ReconciliationWorker(payments, gateway, silentLogger, {
      intervalMs: 1000,
      batchSize: 10,
      staleAfterMs: 0,
      reconcileSubscriptionPayment: async (payment) => {
        if (!payment.providerPaymentId) throw new Error('Missing external charge')
        await cycles.handleCycle({
          subscriptionId: providerSubscriptionId,
          chargeId: payment.providerPaymentId,
        })
      },
    })
    await worker.tick()
    await worker.tick()
    expect((await payments.findById(child.id))?.status).toBe('PAID')
    expect((await subscriptions.findById(view.id))?.cyclesCompleted).toBe(1)
    expect(
      subscriptions.outbox.filter((event) => event.eventName === 'subscription.charge_paid'),
    ).toHaveLength(1)
  })

  test.each([
    'refundOperation',
    'providerFinancialReview',
    'providerFullRefundEvidence',
    'providerFinancialReviewLimit',
  ])('consumer não injeta %s na assinatura antes de qualquer efeito', async (field) => {
    const service = buildService({ subscriptions, payments, planRegistry, gateway })
    await expect(service.execute({ ...baseCommand, metadata: { [field]: null } })).rejects.toThrow(
      'reservados',
    )
    expect(gateway.subscriptionCreatedCount).toBe(0)
    expect(subscriptions.byId.size).toBe(0)
    expect(payments.byId.size).toBe(0)
  })

  test('rejeição antes do efeito é distinguida de erro de domínio após envio ao provedor', async () => {
    const service = buildService({ subscriptions, payments, planRegistry, gateway })
    const before = await service
      .execute({ ...baseCommand, customer: undefined })
      .catch((error) => error)
    expect(
      buildErrorResponse({ error: before, code: 'UNKNOWN', logger: silentLogger }).body,
    ).toMatchObject({
      paymentCreation: 'not_started',
      error: { code: 'SUBSCRIPTION_DATA_INCOMPLETE' },
    })
    gateway.createCardSubscription = async () => {
      throw new ValidationError('Falha após envio')
    }
    const after = await service
      .execute({ ...baseCommand, idempotencyKey: 'idem-post-effect' })
      .catch((error) => error)
    expect(
      buildErrorResponse({ error: after, code: 'UNKNOWN', logger: silentLogger }).body,
    ).not.toHaveProperty('paymentCreation')
  })
  test('cria plano + assinatura, ativa e cria o pagamento do 1º ciclo (PAID)', async () => {
    const view = await buildService({ subscriptions, payments, planRegistry, gateway }).execute(
      baseCommand,
    )

    expect(view.status).toBe('ACTIVE')
    expect(view.cyclesCompleted).toBe(1)
    expect(view.card).toEqual({ brand: 'visa', last4: '4242' })
    expect(view.providerSubscriptionId).toBeTruthy()
    expect(gateway.planCreatedCount).toBe(1)
    expect(gateway.subscriptionCreatedCount).toBe(1)

    // Pagamento do 1º ciclo criado, PAGO, ligado à assinatura.
    expect(payments.byId.size).toBe(1)
    const cycle = [...payments.byId.values()][0]!
    expect(cycle.status).toBe('PAID')
    expect(cycle.subscriptionId).toBe(view.id)
    expect(cycle.method.type).toBe('CREDIT_CARD')
    expect(payments.outbox.some((e) => e.eventName === 'payment.paid')).toBe(true)
    expect(subscriptions.outbox.some((e) => e.eventName === 'subscription.activated')).toBe(true)

    // A view da criação expõe o pagamento do 1º ciclo (o funil linka ao lead
    // sem esperar o webhook) e o `payment.paid` carrega o subscriptionId.
    expect(view.firstPayment).toEqual({
      id: cycle.id,
      status: 'PAID',
      paidAt: cycle.paidAt?.toISOString() ?? null,
    })
    const paidEvent = payments.outbox.find((e) => e.eventName === 'payment.paid')!
    expect(paidEvent.payload.subscriptionId).toBe(view.id)
  })

  test('metadata da assinatura (leadId/offerId) propaga ao pagamento do ciclo', async () => {
    const view = await buildService({ subscriptions, payments, planRegistry, gateway }).execute({
      ...baseCommand,
      metadata: { leadId: 'lead-1', offerId: 'offer-1' },
    })

    const cycle = [...payments.byId.values()][0]!
    expect(cycle.metadata.leadId).toBe('lead-1')
    expect(cycle.metadata.offerId).toBe('offer-1')
    expect(cycle.metadata.subscriptionId).toBe(view.id)
  })

  test('reusa o plano para o mesmo (intervalo, repetições)', async () => {
    const service = buildService({ subscriptions, payments, planRegistry, gateway })
    await service.execute(baseCommand)
    await service.execute({
      ...baseCommand,
      idempotencyKey: 'idem-sub-0002',
      requestHash: 'hash-B',
    })

    expect(gateway.planCreatedCount).toBe(1) // 2ª assinatura reaproveitou o plano
    expect(gateway.subscriptionCreatedCount).toBe(2)
  })

  test('é idempotente: mesma chave+payload não cria 2ª assinatura', async () => {
    const idempotency = new InMemoryIdempotencyStore()
    const service = buildService({ subscriptions, payments, planRegistry, gateway, idempotency })
    const first = await service.execute(baseCommand)
    const second = await service.execute(baseCommand)

    expect(second.id).toBe(first.id)
    expect(gateway.subscriptionCreatedCount).toBe(1)
  })

  test('mesma chave com payload diferente → conflito', async () => {
    const idempotency = new InMemoryIdempotencyStore()
    const service = buildService({ subscriptions, payments, planRegistry, gateway, idempotency })
    await service.execute(baseCommand)
    await expect(
      service.execute({ ...baseCommand, requestHash: 'hash-DIFERENTE' }),
    ).rejects.toBeInstanceOf(IdempotencyConflictError)
  })

  test('rejeita assinatura sem data de nascimento (422) e não cria nada', async () => {
    const { birth: _drop, ...noBirth } = customer
    await expect(
      buildService({ subscriptions, payments, planRegistry, gateway }).execute({
        ...baseCommand,
        customer: noBirth,
      }),
    ).rejects.toBeInstanceOf(SubscriptionDataIncompleteError)
    expect(gateway.subscriptionCreatedCount).toBe(0)
  })

  test('1ª cobrança em análise (waiting) → assinatura e ciclo PENDING', async () => {
    gateway.subscriptionStatus = 'PENDING'
    gateway.firstChargeStatus = 'PENDING'
    const view = await buildService({ subscriptions, payments, planRegistry, gateway }).execute(
      baseCommand,
    )
    expect(view.status).toBe('PENDING')
    expect(view.cyclesCompleted).toBe(0)
    const cycle = [...payments.byId.values()][0]!
    expect(cycle.status).toBe('PENDING')
  })

  test('reserva em andamento → IdempotencyInFlightError', async () => {
    const idempotency = new InMemoryIdempotencyStore()
    await idempotency.reserve({
      consumerId: 'sys-a',
      key: baseCommand.idempotencyKey,
      requestHash: baseCommand.requestHash,
      inFlightTtlSeconds: 120,
    })
    await expect(
      buildService({ subscriptions, payments, planRegistry, gateway, idempotency }).execute(
        baseCommand,
      ),
    ).rejects.toBeInstanceOf(IdempotencyInFlightError)
  })

  test('falha após plano externo conserva a assinatura incerta sem reenviar após a limpeza HTTP', async () => {
    const idempotency = new InMemoryIdempotencyStore()
    const service = buildService({ subscriptions, payments, planRegistry, gateway, idempotency })

    gateway.failSubscriptionCreate = true
    const original = await service.execute(baseCommand)
    expect(original.status).toBe('PENDING')
    expect(gateway.planCreatedCount).toBe(1)

    gateway.failSubscriptionCreate = false
    expect((await service.execute(baseCommand)).id).toBe(original.id)
    expect(gateway.subscriptionCreatedCount).toBe(0)

    idempotency.clockSkewMs = 3_601_000
    await idempotency.cleanupExpired()
    const view = await service.execute(baseCommand)
    expect(view.id).toBe(original.id)
    expect(view.status).toBe('PENDING')
    expect(gateway.subscriptionCreatedCount).toBe(0)
    expect((await subscriptions.findById(view.id))?.providerCreation?.state).toBe('UNKNOWN')
  })

  test('normal subscription hash survives reservation cleanup and cannot silently reuse another body', async () => {
    const idempotency = new InMemoryIdempotencyStore()
    const service = buildService({ subscriptions, payments, planRegistry, gateway, idempotency })
    const original = await service.execute(baseCommand)
    idempotency.clockSkewMs = 3_601_000
    await idempotency.cleanupExpired()
    await expect(
      service.execute({ ...baseCommand, requestHash: 'changed', amountInCents: 2000 }),
    ).rejects.toBeInstanceOf(IdempotencyConflictError)
    expect(gateway.subscriptionCreatedCount).toBe(1)
    expect((await subscriptions.findById(original.id))?.amount.amountInCents).toBe(1000n)
  })

  test('a normal draft saved before interruption resumes its original identity', async () => {
    const idempotency = new InMemoryIdempotencyStore()
    const service = buildService({ subscriptions, payments, planRegistry, gateway, idempotency })
    const save = subscriptions.save.bind(subscriptions)
    let failed = false
    subscriptions.save = async (value) => {
      await save(value)
      if (!failed) {
        failed = true
        throw new Error('Controlled after draft')
      }
    }
    await expect(service.execute(baseCommand)).rejects.toThrow('Controlled after draft')
    const prepared = [...subscriptions.byId.values()][0]
    if (!prepared) throw new Error('Missing prepared subscription')
    expect(prepared.providerCreation?.state).toBe('PREPARED')
    expect(gateway.subscriptionCreatedCount).toBe(0)
    const resumed = await service.execute(baseCommand)
    expect(resumed.id).toBe(prepared.id)
    expect(gateway.subscriptionCreatedCount).toBe(1)
    expect(gateway.planCreatedCount).toBe(1)
  })

  test('a late normal creation response preserves a concurrently cancelled subscription', async () => {
    const service = buildService({ subscriptions, payments, planRegistry, gateway })
    const create = gateway.createCardSubscription.bind(gateway)
    gateway.createCardSubscription = async (input) => {
      const result = await create(input)
      const stored = await subscriptions.findById(input.subscriptionId)
      if (!stored) throw new Error('Missing subscription during callback')
      stored.registerProviderSubscription(result.providerSubscriptionId)
      stored.activate()
      stored.cancel()
      await subscriptions.save(stored)
      return result
    }
    const view = await service.execute(baseCommand)
    expect(view.status).toBe('CANCELED')
    expect((await subscriptions.findById(view.id))?.status).toBe('CANCELED')
    expect(gateway.subscriptionCreatedCount).toBe(1)
  })
})

describe('CancelSubscriptionService', () => {
  let subscriptions: InMemorySubscriptionRepository
  let payments: InMemoryPaymentRepository
  let planRegistry: InMemorySubscriptionPlanRegistry
  let gateway: FakePixGateway
  let subId: string
  let providerSubId: string

  beforeEach(async () => {
    payments = new InMemoryPaymentRepository()
    subscriptions = new InMemorySubscriptionRepository(payments)
    planRegistry = new InMemorySubscriptionPlanRegistry()
    gateway = new FakePixGateway()
    const view = await buildService({ subscriptions, payments, planRegistry, gateway }).execute(
      baseCommand,
    )
    subId = view.id
    providerSubId = view.providerSubscriptionId as string
  })

  test('cancela na Efí e marca CANCELED; escopado por consumidor', async () => {
    const cancel = new CancelSubscriptionService(
      subscriptions,
      gateway,
      silentLogger,
      new InMemorySubscriptionOperationRepository(),
    )
    const view = await cancel.execute('sys-a', subId)

    expect(view.status).toBe('CANCELED')
    expect(view.canceledAt).not.toBeNull()
    expect(gateway.canceledSubscriptionIds).toContain(providerSubId)
    expect(subscriptions.outbox.some((e) => e.eventName === 'subscription.canceled')).toBe(true)
  })

  test('assinatura de outro consumidor → 404 (SubscriptionNotFound)', async () => {
    const cancel = new CancelSubscriptionService(
      subscriptions,
      gateway,
      silentLogger,
      new InMemorySubscriptionOperationRepository(),
    )
    await expect(cancel.execute('sys-b', subId)).rejects.toThrow()
  })

  test('não anuncia cancelamento se a Efí ainda retorna ACTIVE; conserva pedido durável', async () => {
    gateway.cancelSubscription = async () => {}
    gateway.subscriptionStatus = 'ACTIVE'
    const cancel = new CancelSubscriptionService(
      subscriptions,
      gateway,
      silentLogger,
      new InMemorySubscriptionOperationRepository(),
    )
    await expect(cancel.execute('sys-a', subId)).rejects.toThrow('confirmando')
    const current = await subscriptions.findById(subId)
    expect(current?.status).toBe('ACTIVE')
    expect(current?.cancelRequestedAt).toBeInstanceOf(Date)
    expect(current?.canceledAt).toBeNull()
    expect(
      subscriptions.outbox.filter((event) => event.eventName === 'subscription.canceled'),
    ).toHaveLength(0)
  })

  test('resposta do PUT perdida mas GET confirma cancelamento: conclui sem falso erro financeiro', async () => {
    gateway.cancelSubscription = async () => {
      gateway.subscriptionStatus = 'CANCELED'
      throw new Error('Resposta perdida')
    }
    const cancel = new CancelSubscriptionService(
      subscriptions,
      gateway,
      silentLogger,
      new InMemorySubscriptionOperationRepository(),
    )
    expect((await cancel.execute('sys-a', subId)).status).toBe('CANCELED')
    expect(
      subscriptions.outbox.filter((event) => event.eventName === 'subscription.canceled'),
    ).toHaveLength(1)
  })

  test('cancelar uma já cancelada é idempotente (não chama a Efí de novo)', async () => {
    const cancel = new CancelSubscriptionService(
      subscriptions,
      gateway,
      silentLogger,
      new InMemorySubscriptionOperationRepository(),
    )
    await cancel.execute('sys-a', subId)
    await cancel.execute('sys-a', subId)
    expect(gateway.canceledSubscriptionIds.filter((id) => id === providerSubId)).toHaveLength(1)
  })

  test('GetSubscription é escopado por consumidor', async () => {
    const get = new GetSubscriptionService(
      subscriptions,
      new InMemorySubscriptionOperationRepository(),
      new InMemorySubscriptionBillingRepository(),
    )
    expect((await get.execute('sys-a', subId)).id).toBe(subId)
    await expect(get.execute('sys-b', subId)).rejects.toThrow()
  })
})

describe('HandleSubscriptionNotificationService (ciclos)', () => {
  let subscriptions: InMemorySubscriptionRepository
  let payments: InMemoryPaymentRepository
  let gateway: FakePixGateway
  let inbox: InMemoryWebhookInbox
  let handler: HandleSubscriptionNotificationService
  let providerSubId: string
  let subId: string

  beforeEach(async () => {
    payments = new InMemoryPaymentRepository()
    subscriptions = new InMemorySubscriptionRepository(payments)
    gateway = new FakePixGateway()
    // Assinatura criada SEM 1ª cobrança na resposta → o handler cria os ciclos.
    gateway.firstChargeStatus = undefined
    gateway.subscriptionStatus = 'PENDING'
    const view = await buildService({
      subscriptions,
      payments,
      planRegistry: new InMemorySubscriptionPlanRegistry(),
      gateway,
    }).execute(baseCommand)
    subId = view.id
    providerSubId = view.providerSubscriptionId as string

    inbox = new InMemoryWebhookInbox()
    // Explicit source observations for provider-generated recurring invoices in this fixture.
    const read = gateway.getCardCharge.bind(gateway)
    gateway.observeCreatedCharge = async ({ id }) => {
      const charge = await read(id)
      return {
        providerPaymentId: charge.providerPaymentId,
        localReference: subId,
        method: 'CREDIT_CARD',
        currency: 'BRL',
        amountInCents: charge.amountInCents,
        status: charge.status,
        paidAt: charge.paidAt ?? null,
        failureReason: charge.failureReason,
      }
    }
    handler = new HandleSubscriptionNotificationService(
      subscriptions,
      payments,
      gateway,
      inbox,
      silentLogger,
    )
  })

  test('1º ciclo pago cria o pagamento-filho, ativa o pai e emite payment.paid', async () => {
    gateway.cardStatus = 'PAID'
    gateway.setCycleChargeAmount('cycle-1', 1000n)
    await handler.handleCycle({ subscriptionId: providerSubId, chargeId: 'cycle-1' })

    const cycle = await payments.findByProviderPaymentId('EFI', 'cycle-1')
    expect(cycle?.status).toBe('PAID')
    expect(cycle?.subscriptionId).toBe(subId)
    expect(payments.outbox.some((e) => e.eventName === 'payment.paid')).toBe(true)

    const sub = await subscriptions.findById(subId)
    expect(sub?.status).toBe('ACTIVE')
    expect(sub?.cyclesCompleted).toBe(1)
  })

  test('notificação duplicada (mesmo status) é ignorada', async () => {
    gateway.cardStatus = 'PAID'
    gateway.setCycleChargeAmount('cycle-1', 1000n)
    await handler.handleCycle({ subscriptionId: providerSubId, chargeId: 'cycle-1' })
    await handler.handleCycle({ subscriptionId: providerSubId, chargeId: 'cycle-1' })

    expect(payments.outbox.filter((e) => e.eventName === 'payment.paid')).toHaveLength(1)
    expect((await subscriptions.findById(subId))?.cyclesCompleted).toBe(1)
  })

  test('valor divergente NÃO cria a linha do ciclo', async () => {
    gateway.cardStatus = 'PAID'
    gateway.overrideAmountInCents = 1n // assinatura é de 1000
    await handler.handleCycle({ subscriptionId: providerSubId, chargeId: 'cycle-x' })

    expect(await payments.findByProviderPaymentId('EFI', 'cycle-x')).toBeNull()
    expect((await subscriptions.findById(subId))?.cyclesCompleted).toBe(0)
  })

  test('2º ciclo cria um 2º pagamento-filho e conta o ciclo', async () => {
    gateway.cardStatus = 'PAID'
    gateway.setCycleChargeAmount('cycle-1', 1000n)
    gateway.setCycleChargeAmount('cycle-2', 1000n)
    await handler.handleCycle({ subscriptionId: providerSubId, chargeId: 'cycle-1' })
    await handler.handleCycle({ subscriptionId: providerSubId, chargeId: 'cycle-2' })

    expect(payments.byId.size).toBe(2)
    expect((await subscriptions.findById(subId))?.cyclesCompleted).toBe(2)
  })

  test('assinatura ainda não persistida → no-op (reprocessável), sem lançar', async () => {
    gateway.cardStatus = 'PAID'
    await handler.handleCycle({ subscriptionId: 'sub-desconhecida', chargeId: 'cycle-1' })
    expect(payments.byId.size).toBe(0)
  })

  test('ciclo FALHO emite payment.failed com o subscriptionId (dunning do funil)', async () => {
    gateway.cardStatus = 'FAILED'
    gateway.setCycleChargeAmount('cycle-1', 1000n)
    await handler.handleCycle({ subscriptionId: providerSubId, chargeId: 'cycle-1' })

    const failed = payments.outbox.find((e) => e.eventName === 'payment.failed')
    expect(failed).toBeDefined()
    expect(failed!.payload.subscriptionId).toBe(subId)
    // Um ciclo falho NÃO cancela a assinatura (a Efí pode retentar).
    expect((await subscriptions.findById(subId))?.status).not.toBe('CANCELED')
  })

  test('recusa seguida de confirmação real liquida o mesmo ciclo uma única vez', async () => {
    gateway.setCycleChargeAmount('recovered-cycle', 1000n)
    gateway.cardStatus = 'FAILED'
    await handler.handleCycle({ subscriptionId: providerSubId, chargeId: 'recovered-cycle' })
    const failed = await payments.findByProviderPaymentId('EFI', 'recovered-cycle')
    gateway.cardStatus = 'PAID'
    await handler.handleCycle({ subscriptionId: providerSubId, chargeId: 'recovered-cycle' })
    await handler.handleCycle({ subscriptionId: providerSubId, chargeId: 'recovered-cycle' })
    const recovered = await payments.findByProviderPaymentId('EFI', 'recovered-cycle')
    expect(recovered?.id).toBe(failed?.id)
    expect(recovered?.status).toBe('PAID')
    expect(payments.outbox.filter((e) => e.eventName === 'payment.paid')).toHaveLength(1)
    expect((await subscriptions.findById(subId))?.cyclesCompleted).toBe(1)
  })

  test('recusa não é regularizada quando o valor confirmado diverge', async () => {
    gateway.setCycleChargeAmount('mismatched-cycle', 1000n)
    gateway.cardStatus = 'FAILED'
    await handler.handleCycle({ subscriptionId: providerSubId, chargeId: 'mismatched-cycle' })
    gateway.cardStatus = 'PAID'
    gateway.setCycleChargeAmount('mismatched-cycle', 500n)
    await expect(
      handler.handleCycle({ subscriptionId: providerSubId, chargeId: 'mismatched-cycle' }),
    ).rejects.toMatchObject({ code: 'PROVIDER_SETTLEMENT_AMOUNT_MISMATCH' })
    expect((await payments.findByProviderPaymentId('EFI', 'mismatched-cycle'))?.status).toBe(
      'FAILED',
    )
    expect(payments.outbox.filter((e) => e.eventName === 'payment.paid')).toHaveLength(0)
  })

  test.each([
    false,
    true,
  ])('motivo da operadora acompanha ciclo recusado e seu evento, com linha pendente prévia: %s', async (pending) => {
    gateway.setCycleChargeAmount('cycle-failure', 1000n)
    if (pending) {
      gateway.cardStatus = 'PENDING'
      await handler.handleCycle({ subscriptionId: providerSubId, chargeId: 'cycle-failure' })
    }
    gateway.cardStatus = 'FAILED'
    gateway.cardFailureReason = 'Falha no pagamento - 54 - Cartão vencido.'
    await handler.handleCycle({ subscriptionId: providerSubId, chargeId: 'cycle-failure' })
    const cycle = await payments.findByProviderPaymentId('EFI', 'cycle-failure')
    expect(cycle?.toSnapshot().failureReason).toBe(gateway.cardFailureReason)
    const event = payments.outbox.find((e) => e.eventName === 'payment.failed')
    expect(event?.payload.reason).toBe(gateway.cardFailureReason)
    expect((await subscriptions.findById(subId))?.status).not.toBe('CANCELED')
  })
})

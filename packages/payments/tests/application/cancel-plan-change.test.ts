import { beforeEach, describe, expect, test } from 'bun:test'
import { CancelSubscriptionService } from '../../src/application/cancel-subscription/cancel-subscription.service'
import type { CreateSubscriptionCommand } from '../../src/application/create-subscription/create-subscription.command'
import { CreateSubscriptionService } from '../../src/application/create-subscription/create-subscription.service'
import { GetSubscriptionService } from '../../src/application/get-subscription/get-subscription.service'
import { createSubscriptionOperation } from '../../src/domain/subscription/subscription-operation'
import type { Logger } from '../../src/infrastructure/logging/logger'
import {
  FakePixGateway,
  InMemoryIdempotencyStore,
  InMemoryPaymentRepository,
  InMemorySubscriptionPlanRegistry,
  InMemorySubscriptionRepository,
  silentLogger,
} from '../fakes/in-memory'
import { InMemorySubscriptionBillingRepository } from '../fakes/subscription-billing-repository'
import { InMemorySubscriptionOperationRepository } from '../fakes/subscription-operation-repository'

// A troca de plano da família (Famílias e Escolas, lote 15): o funil cancela a assinatura antiga
// com a origem PLAN_CHANGE e lê o período pago, a cobrança do ciclo e a operação pendente.
// Contrato em docs/familias-e-escolas/contratos/lote-15-planos.md (seção 8.2).
const ACCOUNT = '22222222-2222-4222-8222-222222222222'
const PLAN_CHANGE = '33333333-3333-4333-8333-333333333333'

const command: CreateSubscriptionCommand = {
  consumerId: 'funnel',
  idempotencyKey: 'idem-plan-change-0001',
  requestHash: 'hash-plan-change',
  amountInCents: 6990,
  intervalMonths: 1,
  card: { token: 'paytok-abc', brand: 'visa', last4: '4321' },
  customer: {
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
  },
}

function recordingLogger() {
  const lines: { level: string; event: string; ctx: Record<string, unknown> }[] = []
  const logger: Logger = {
    ...silentLogger,
    info: (event: string, ctx?: Record<string, unknown>) => {
      lines.push({ level: 'info', event, ctx: ctx ?? {} })
    },
    error: (event: string, ctx?: Record<string, unknown>) => {
      lines.push({ level: 'error', event, ctx: ctx ?? {} })
    },
  }
  return { logger, lines }
}

async function failureOf(task: Promise<unknown>) {
  try {
    await task
    return null
  } catch (error) {
    return error as Error & { code?: string }
  }
}

describe('cancelar pela troca de plano (PLAN_CHANGE)', () => {
  let subscriptions: InMemorySubscriptionRepository
  let gateway: FakePixGateway
  let operations: InMemorySubscriptionOperationRepository
  let subId: string
  let providerSubId: string

  beforeEach(async () => {
    const initialPayments = new InMemoryPaymentRepository()
    subscriptions = new InMemorySubscriptionRepository(initialPayments)
    gateway = new FakePixGateway()
    operations = new InMemorySubscriptionOperationRepository()
    const view = await new CreateSubscriptionService(
      subscriptions,
      initialPayments,
      new InMemorySubscriptionPlanRegistry(),
      gateway,
      new InMemoryIdempotencyStore(),
      { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
      silentLogger,
    ).execute(command)
    subId = view.id
    providerSubId = view.providerSubscriptionId as string
  })

  function service(logger: Logger = silentLogger) {
    return new CancelSubscriptionService(subscriptions, gateway, logger, operations)
  }

  test('cancela na Efí com a origem PLAN_CHANGE e a conta como autora; o log leva a troca', async () => {
    const { logger, lines } = recordingLogger()
    const view = await service(logger).executeForPlanChange('funnel', subId, ACCOUNT, PLAN_CHANGE)
    expect(view.status).toBe('CANCELED')
    expect(gateway.canceledSubscriptionIds).toEqual([providerSubId])
    const saved = await subscriptions.findById(subId)
    expect(saved?.cancellationRecord).toMatchObject({
      origin: 'PLAN_CHANGE',
      actorId: ACCOUNT,
      endedStatus: 'CANCELED',
    })
    expect(saved?.cancellationRecord?.requestedAt).toBeInstanceOf(Date)
    const line = lines.find((l) => l.event === 'subscription.cancellation.plan_change')
    expect(line?.ctx).toMatchObject({
      subscriptionId: subId,
      consumerId: 'funnel',
      accountId: ACCOUNT,
      planChangeId: PLAN_CHANGE,
    })
    // Nenhum dado pessoal no log da troca.
    expect(JSON.stringify(line?.ctx)).not.toContain('joao')
  })

  test('escopada pelo consumidor: a assinatura de outro é 404 e nada é cancelado', async () => {
    const error = await failureOf(
      service().executeForPlanChange('member-shell', subId, ACCOUNT, PLAN_CHANGE),
    )
    expect(error?.code).toBe('SUBSCRIPTION_NOT_FOUND')
    expect(gateway.canceledSubscriptionIds).toHaveLength(0)
    expect((await subscriptions.findById(subId))?.cancelRequestedAt).toBeNull()
  })

  test('idempotente: já cancelada devolve a view sem chamar a Efí de novo', async () => {
    await service().executeForPlanChange('funnel', subId, ACCOUNT, PLAN_CHANGE)
    const again = await service().executeForPlanChange('funnel', subId, ACCOUNT, PLAN_CHANGE)
    expect(again.status).toBe('CANCELED')
    expect(gateway.canceledSubscriptionIds).toHaveLength(1)
  })

  test('a operadora ainda não confirmou: 409 pendente e o pedido durável fica com PLAN_CHANGE', async () => {
    gateway.cancelSubscription = async () => {}
    gateway.subscriptionStatus = 'ACTIVE'
    const { logger, lines } = recordingLogger()
    const error = await failureOf(
      service(logger).executeForPlanChange('funnel', subId, ACCOUNT, PLAN_CHANGE),
    )
    expect(error?.code).toBe('SUBSCRIPTION_CANCELLATION_PENDING')
    // Acerto 3: ERROR alertável, com a troca, a conta e a assinatura, sem dado pessoal.
    const failed = lines.find(
      (line) => line.event === 'subscription.cancellation.plan_change_failed',
    )
    expect(failed?.level).toBe('error')
    expect(failed?.ctx).toEqual({
      subscriptionId: subId,
      consumerId: 'funnel',
      accountId: ACCOUNT,
      planChangeId: PLAN_CHANGE,
      code: 'SUBSCRIPTION_CANCELLATION_PENDING',
    })
    const current = await subscriptions.findById(subId)
    expect(current?.status).toBe('ACTIVE')
    expect(current?.cancelRequestedAt).toBeInstanceOf(Date)
    expect(current?.cancellationRecord).toMatchObject({ origin: 'PLAN_CHANGE', actorId: ACCOUNT })
  })

  test('um pedido da própria família já em andamento não é trocado pela troca de plano', async () => {
    gateway.cancelSubscription = async () => {}
    gateway.subscriptionStatus = 'ACTIVE'
    await failureOf(service().execute('funnel', subId))
    await failureOf(service().executeForPlanChange('funnel', subId, ACCOUNT, PLAN_CHANGE))
    expect((await subscriptions.findById(subId))?.cancellationRecord?.origin).toBe('CONSUMER')
  })

  test('conta ou troca fora do formato: recusado antes de ler a assinatura', async () => {
    for (const [account, change] of [
      ['nao-e-uuid', PLAN_CHANGE],
      [ACCOUNT, 'x'],
    ] as const) {
      const error = await failureOf(
        service().executeForPlanChange('funnel', subId, account, change),
      )
      expect(error?.code).toBe('VALIDATION_ERROR')
    }
    expect(gateway.canceledSubscriptionIds).toHaveLength(0)
  })
})

describe('a leitura da assinatura para o funil (billing e pendingOperation)', () => {
  test('anexa o período pago, a cobrança do ciclo e a operação em andamento; escopada', async () => {
    const initialPayments = new InMemoryPaymentRepository()
    const subscriptions = new InMemorySubscriptionRepository(initialPayments)
    const gateway = new FakePixGateway()
    const operations = new InMemorySubscriptionOperationRepository()
    const billing = new InMemorySubscriptionBillingRepository()
    const now = new Date('2026-09-03T15:00:00.000Z')
    const created = await new CreateSubscriptionService(
      subscriptions,
      initialPayments,
      new InMemorySubscriptionPlanRegistry(),
      gateway,
      new InMemoryIdempotencyStore(),
      { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
      silentLogger,
    ).execute(command)
    const get = new GetSubscriptionService(subscriptions, operations, billing, () => now)

    // Sem prova de período nem operação: os campos existem, vazios.
    const empty = await get.execute('funnel', created.id)
    expect(empty.billing).toEqual({
      nextExecution: null,
      scheduleObservedAt: null,
      paidPeriod: null,
      paidCycle: null,
    })
    expect(empty.pendingOperation).toBeNull()

    const paid = {
      nextExecution: '2026-10-03',
      scheduleObservedAt: now.toISOString(),
      paidPeriod: { startsAt: '2026-09-03T12:00:00.000Z', endsAt: '2026-10-03T12:00:00.000Z' },
      paidCycle: {
        paymentId: '44444444-4444-4444-8444-444444444444',
        amountInCents: 6990,
        paidAt: '2026-09-03T12:00:05.000Z',
      },
    }
    billing.views.set(created.id, paid)
    await operations.create(
      createSubscriptionOperation({
        subscriptionId: created.id,
        consumerId: 'funnel',
        providerSubscriptionId: created.providerSubscriptionId as string,
        kind: 'CARD_UPDATE',
        now,
      }),
    )
    const view = await get.execute('funnel', created.id)
    expect(view.billing).toEqual(paid)
    expect(view.pendingOperation).toEqual({ kind: 'CARD_UPDATE', state: 'READY' })
    // Nada do cartão além de bandeira e final.
    expect(view.card).toEqual({ brand: 'visa', last4: '4321' })

    const other = await failureOf(get.execute('member-shell', created.id))
    expect((other as { code?: string } | null)?.code).toBe('SUBSCRIPTION_NOT_FOUND')
  })
})

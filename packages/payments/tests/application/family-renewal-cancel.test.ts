import { beforeEach, describe, expect, test } from 'bun:test'
import { FAMILY_ORDER_BILLING_SOURCE } from '@sistemazero/core/commerce/family-order'
import type { FamilyRenewalExecution } from '@sistemazero/core/commerce/family-renewal'
import { CancelSubscriptionService } from '../../src/application/cancel-subscription/cancel-subscription.service'
import { CreateSubscriptionService } from '../../src/application/create-subscription/create-subscription.service'
import {
  FakePixGateway,
  InMemoryIdempotencyStore,
  InMemoryPaymentRepository,
  InMemorySubscriptionPlanRegistry,
  InMemorySubscriptionRepository,
  silentLogger,
} from '../fakes/in-memory'
import { InMemorySubscriptionOperationRepository } from '../fakes/subscription-operation-repository'

describe('cancelar renovação pelo contrato familiar', () => {
  let repository: InMemorySubscriptionRepository
  let gateway: FakePixGateway
  let service: CancelSubscriptionService
  let command: FamilyRenewalExecution
  beforeEach(async () => {
    repository = new InMemorySubscriptionRepository()
    gateway = new FakePixGateway()
    service = new CancelSubscriptionService(
      repository,
      gateway,
      silentLogger,
      new InMemorySubscriptionOperationRepository(),
    )
    const orderId = crypto.randomUUID(),
      chargeId = crypto.randomUUID(),
      familyId = crypto.randomUUID()
    const subscription = await new CreateSubscriptionService(
      repository,
      new InMemoryPaymentRepository(),
      new InMemorySubscriptionPlanRegistry(),
      gateway,
      new InMemoryIdempotencyStore(),
      { idempotencyTtlSeconds: 3600, idempotencyInFlightTtlSeconds: 120 },
      silentLogger,
    ).execute({
      consumerId: 'funnel',
      idempotencyKey: crypto.randomUUID(),
      requestHash: 'family-renewal-fixture',
      amountInCents: 29700,
      intervalMonths: 1,
      card: { token: 'fixture-token', brand: 'visa', last4: '4242' },
      customer: {
        name: 'Pessoa de teste',
        email: 'comprador@example.com',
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
      metadata: {
        familyId,
        familyOrderId: orderId,
        chargeId,
        billingAudienceSource: FAMILY_ORDER_BILLING_SOURCE,
      },
    })
    command = {
      purpose: 'family_renewal_cancel_v1',
      operationId: crypto.randomUUID(),
      familyId,
      actorId: crypto.randomUUID(),
      target: { orderId, chargeId, subscriptionId: subscription.id },
    }
  })

  test('registra o adulto real e devolve somente o recibo do contrato; repetição não chama a operadora', async () => {
    const result = await service.executeForFamily('funnel', command)
    expect(result).toEqual({
      operationId: command.operationId,
      target: command.target,
      status: 'canceled',
    })
    const saved = await repository.findById(command.target.subscriptionId)
    expect(saved?.cancellationRecord).toMatchObject({
      origin: 'CUSTOMER',
      actorId: command.actorId,
    })
    expect(await service.executeForFamily('funnel', command)).toEqual(result)
    expect(gateway.canceledSubscriptionIds.length).toBe(1)
  })

  test('outro consumidor ou coordenadas familiares diferentes não executam o cancelamento', async () => {
    await expect(service.executeForFamily('outro', command)).rejects.toMatchObject({
      code: 'SUBSCRIPTION_NOT_FOUND',
    })
    for (const changed of [
      { ...command, familyId: crypto.randomUUID() },
      { ...command, target: { ...command.target, orderId: crypto.randomUUID() } },
      { ...command, target: { ...command.target, chargeId: crypto.randomUUID() } },
    ])
      await expect(service.executeForFamily('funnel', changed)).rejects.toMatchObject({
        code: 'SUBSCRIPTION_NOT_FOUND',
      })
    expect(gateway.canceledSubscriptionIds.length).toBe(0)
    expect((await repository.findById(command.target.subscriptionId))?.cancelRequestedAt).toBeNull()
  })
})

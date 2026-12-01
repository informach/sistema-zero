import { beforeEach, describe, expect, test } from 'bun:test'
import type { ProcessPaymentCommand } from '../../src/application/process-payment/process-payment.command'
import { ProcessPaymentService } from '../../src/application/process-payment/process-payment.service'
import {
  BoletoDataIncompleteError,
  CardDataIncompleteError,
  IdempotencyConflictError,
} from '../../src/domain/payment/payment.errors'
import { ValidationError } from '../../src/domain/shared/errors'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import {
  FakePixGateway,
  InMemoryIdempotencyStore,
  InMemoryPaymentRepository,
  silentLogger,
} from '../fakes/in-memory'

describe('ProcessPaymentService (Pix)', () => {
  let repo: InMemoryPaymentRepository
  let gateway: FakePixGateway
  let idempotency: InMemoryIdempotencyStore
  let service: ProcessPaymentService

  const baseCommand: ProcessPaymentCommand = {
    consumerId: 'sys-a',
    idempotencyKey: 'idem-12345678',
    requestHash: 'hash-A',
    amountInCents: 1000,
    method: 'PIX',
    description: 'Pedido #1',
    metadata: { orderId: 'order-1' },
  }

  beforeEach(() => {
    repo = new InMemoryPaymentRepository()
    gateway = new FakePixGateway()
    idempotency = new InMemoryIdempotencyStore()
    service = new ProcessPaymentService(
      repo,
      gateway,
      idempotency,
      {
        pixKey: 'pix@loja.com',
        idempotencyTtlSeconds: 3600,
        idempotencyInFlightTtlSeconds: 120,
        asyncChargeCreation: false,
        boletoDefaultExpiresDays: 3,
      },
      silentLogger,
    )
  })

  test('cria a cobrança Pix, persiste e emite evento', async () => {
    const view = await service.execute(baseCommand)

    expect(view.status).toBe('PENDING')
    expect(view.method).toBe('PIX')
    expect(view.amountInCents).toBe('1000')
    expect(view.pix?.copiaECola).toContain('PIX-FAKE')
    expect(repo.byId.size).toBe(1)
    expect(repo.outbox.some((e) => e.eventName === 'payment.created')).toBe(true)
  })

  test('a synchronous provider call already has a durable local payment identity', async () => {
    const create = gateway.createPixCharge.bind(gateway)
    const observations: unknown[] = []
    gateway.createPixCharge = async (input) => {
      const retained = await repo.findById(input.paymentId)
      observations.push({
        status: retained?.status,
        key: retained?.idempotencyKey,
        creation: retained?.providerCreation?.state,
        txid: retained?.txid,
      })
      return create(input)
    }
    const view = await service.execute(baseCommand)
    expect(observations).toEqual([
      {
        status: 'PENDING',
        key: baseCommand.idempotencyKey,
        creation: 'EXECUTING',
        txid: gateway.pixCreationReference(view.id),
      },
    ])
  })

  test('expiry of an HTTP idempotency lease never repeats a provider effect with a lost response', async () => {
    const create = gateway.createPixCharge.bind(gateway)
    gateway.createPixCharge = async (input) => {
      await create(input)
      throw new Error('Controlled loss after the provider created the charge')
    }
    await service.execute(baseCommand).catch(() => {})
    idempotency.clockSkewMs = 121000
    await service.execute(baseCommand).catch(() => {})
    expect(gateway.createdCount).toBe(1)
    expect(repo.byId.size).toBe(1)
  })

  test.each([
    'refundOperation',
    'providerFinancialReview',
    'providerFullRefundEvidence',
    'providerFinancialReviewLimit',
  ])('consumer não injeta %s antes de criar cobrança', async (field) => {
    await expect(service.execute({ ...baseCommand, metadata: { [field]: null } })).rejects.toThrow(
      'reservados',
    )
    expect(gateway.createdCount).toBe(0)
    expect(repo.byId.size).toBe(0)
  })
  test('contrato de compra malformado é rejeitado antes de criar cobrança', async () => {
    for (const metadata of [
      { purchaseContractId: '11111111-1111-8111-8111-111111111111' },
      { purchaseContractHash: 'a'.repeat(64) },
      { purchaseContractId: 'invalid', purchaseContractHash: 'a'.repeat(64) },
      {
        purchaseContractId: '11111111-1111-8111-8111-111111111111',
        purchaseContractHash: 'invalid',
      },
    ]) {
      expect(
        await service.execute({ ...baseCommand, metadata }).catch((error) => error),
      ).toBeInstanceOf(ValidationError)
      expect(gateway.createdCount).toBe(0)
      expect(repo.byId.size).toBe(0)
    }
  })
  test('sinaliza rejeição sem cobrança apenas antes dos efeitos externos', async () => {
    const before = await service
      .execute({ ...baseCommand, method: 'CREDIT_CARD' })
      .catch((error) => error)
    expect(
      buildErrorResponse({ error: before, code: 'UNKNOWN', logger: silentLogger }).body,
    ).toMatchObject({ paymentCreation: 'not_started', error: { code: 'VALIDATION_ERROR' } })
    gateway.createPixCharge = async () => {
      throw new ValidationError('Falha depois do envio')
    }
    const after = await service
      .execute({ ...baseCommand, idempotencyKey: 'idem-after-effect' })
      .catch((error) => error)
    expect(
      buildErrorResponse({ error: after, code: 'UNKNOWN', logger: silentLogger }).body,
    ).not.toHaveProperty('paymentCreation')
  })

  test('Pix com customer → repassa nome/documento normalizado ao gateway (devedor)', async () => {
    const view = await service.execute({
      ...baseCommand,
      customer: {
        name: 'João da Silva',
        email: 'joao@example.com',
        document: '529.982.247-25',
      },
    })

    expect(view.status).toBe('PENDING')
    expect(gateway.lastPixInput?.customer).toEqual({
      name: 'João da Silva',
      document: '52998224725',
    })
  })

  test('Pix sem customer → gateway não recebe devedor (compat preservada)', async () => {
    await service.execute(baseCommand)
    expect(gateway.lastPixInput?.customer).toBeUndefined()
  })

  test('é idempotente: mesma chave+payload não cobra de novo', async () => {
    const first = await service.execute(baseCommand)
    const second = await service.execute(baseCommand)

    expect(second.id).toBe(first.id)
    expect(gateway.createdCount).toBe(1)
  })

  test('mesma chave com payload diferente → conflito', async () => {
    await service.execute(baseCommand)
    await expect(
      service.execute({ ...baseCommand, requestHash: 'hash-DIFERENTE' }),
    ).rejects.toBeInstanceOf(IdempotencyConflictError)
  })

  test('falha de validação (cartão sem telefone) libera a reserva de idempotência', async () => {
    const card = { token: 'tok-1', brand: 'visa', last4: '4242', installments: 1 }
    const customer = {
      name: 'João da Silva',
      email: 'joao@example.com',
      document: '52998224725',
      address: {
        street: 'Rua A',
        number: '100',
        neighborhood: 'Centro',
        zipcode: '01001000',
        city: 'São Paulo',
        state: 'SP',
      },
    }
    await expect(
      service.execute({ ...baseCommand, method: 'CREDIT_CARD', card, customer }),
    ).rejects.toBeInstanceOf(CardDataIncompleteError)

    // Falhou ANTES de qualquer efeito colateral (validação) → reserva liberada →
    // uma nova tentativa (corrigida) não fica presa em conflito.
    const retry = await service.execute({ ...baseCommand, method: 'PIX' })
    expect(retry.status).toBe('PENDING')
  })
})

describe('ProcessPaymentService (Boleto)', () => {
  let repo: InMemoryPaymentRepository
  let gateway: FakePixGateway
  let idempotency: InMemoryIdempotencyStore
  let service: ProcessPaymentService

  const baseBoleto: ProcessPaymentCommand = {
    consumerId: 'sys-a',
    idempotencyKey: 'idem-boleto-001',
    requestHash: 'hash-B',
    amountInCents: 5000,
    method: 'BOLETO',
    customer: {
      name: 'João da Silva',
      email: 'joao@example.com',
      document: '52998224725', // CPF válido (529.982.247-25)
      phone: '11999998888',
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

  const buildService = (asyncChargeCreation: boolean) =>
    new ProcessPaymentService(
      repo,
      gateway,
      idempotency,
      {
        pixKey: 'pix@loja.com',
        idempotencyTtlSeconds: 3600,
        idempotencyInFlightTtlSeconds: 120,
        asyncChargeCreation,
        boletoDefaultExpiresDays: 3,
      },
      silentLogger,
    )

  beforeEach(() => {
    repo = new InMemoryPaymentRepository()
    gateway = new FakePixGateway()
    idempotency = new InMemoryIdempotencyStore()
    service = buildService(false)
  })

  test('cria a cobrança de boleto, persiste e emite evento', async () => {
    const view = await service.execute(baseBoleto)

    expect(view.status).toBe('PENDING')
    expect(view.method).toBe('BOLETO')
    expect(view.boleto?.digitableLine).toBeDefined()
    expect(view.boleto?.pdfUrl).toContain('boleto')
    expect(view.pix).toBeUndefined()
    expect(gateway.boletoCreatedCount).toBe(1)
    expect(repo.outbox.some((e) => e.eventName === 'payment.created')).toBe(true)
  })

  test('rejeita boleto sem pagador (customer)', async () => {
    const { customer: _drop, ...noCustomer } = baseBoleto
    await expect(service.execute(noCustomer)).rejects.toBeInstanceOf(BoletoDataIncompleteError)
    expect(gateway.boletoCreatedCount).toBe(0)
  })

  test('rejeita boleto sem telefone do pagador', async () => {
    const { phone: _drop, ...customer } = baseBoleto.customer!
    await expect(service.execute({ ...baseBoleto, customer })).rejects.toBeInstanceOf(
      BoletoDataIncompleteError,
    )
  })

  test('rejeita boleto sem endereço do pagador', async () => {
    const { address: _drop, ...customer } = baseBoleto.customer!
    await expect(service.execute({ ...baseBoleto, customer })).rejects.toBeInstanceOf(
      BoletoDataIncompleteError,
    )
  })

  test('é idempotente: mesma chave+payload não cobra de novo', async () => {
    const first = await service.execute(baseBoleto)
    const second = await service.execute(baseBoleto)
    expect(second.id).toBe(first.id)
    expect(gateway.boletoCreatedCount).toBe(1)
  })

  test('modo assíncrono aceita sem chamar a Efí (sem boleto ainda)', async () => {
    const asyncService = buildService(true)
    const view = await asyncService.execute(baseBoleto)

    expect(view.status).toBe('PENDING')
    expect(view.boleto).toBeUndefined()
    expect(gateway.boletoCreatedCount).toBe(0)
  })
})

describe('ProcessPaymentService (Cartão)', () => {
  let repo: InMemoryPaymentRepository
  let gateway: FakePixGateway
  let idempotency: InMemoryIdempotencyStore
  let service: ProcessPaymentService

  const baseCard: ProcessPaymentCommand = {
    consumerId: 'sys-a',
    idempotencyKey: 'idem-card-001',
    requestHash: 'hash-C',
    amountInCents: 3700,
    method: 'CREDIT_CARD',
    card: { token: 'paytok-abc', brand: 'visa', last4: '4242', installments: 3 },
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

  const buildService = (asyncChargeCreation: boolean) =>
    new ProcessPaymentService(
      repo,
      gateway,
      idempotency,
      {
        pixKey: 'pix@loja.com',
        idempotencyTtlSeconds: 3600,
        idempotencyInFlightTtlSeconds: 120,
        asyncChargeCreation,
        boletoDefaultExpiresDays: 3,
      },
      silentLogger,
    )

  beforeEach(() => {
    repo = new InMemoryPaymentRepository()
    gateway = new FakePixGateway()
    idempotency = new InMemoryIdempotencyStore()
    service = buildService(false)
  })

  test('cobra o cartão de forma síncrona → PAID, com view.card e sem pix/boleto', async () => {
    const view = await service.execute(baseCard)

    expect(view.status).toBe('PAID')
    expect(view.method).toBe('CREDIT_CARD')
    expect(view.card).toEqual({ brand: 'visa', last4: '4242', installments: 3 })
    expect(view.pix).toBeUndefined()
    expect(view.boleto).toBeUndefined()
    expect(gateway.cardCreatedCount).toBe(1)
    expect(repo.outbox.some((e) => e.eventName === 'payment.created')).toBe(true)
    expect(repo.outbox.some((e) => e.eventName === 'payment.paid')).toBe(true)
  })

  test('cartão recusado (unpaid) → FAILED', async () => {
    gateway.cardStatus = 'FAILED'
    const view = await service.execute(baseCard)

    expect(view.status).toBe('FAILED')
    expect(gateway.cardCreatedCount).toBe(1)
  })

  test('paid card creation uses the actual source payment instant instead of the response clock', async () => {
    const actualDate = new Date('2026-11-20T12:00:00.000Z')
    const observe = gateway.observeCreatedCharge.bind(gateway)
    gateway.observeCreatedCharge = async (input) => ({
      ...(await observe(input)),
      paidAt: actualDate,
    })
    const view = await service.execute(baseCard)
    expect((await repo.findById(view.id))?.paidAt).toEqual(actualDate)
    expect(view.status).toBe('PAID')
  })

  test('a manual card settlement persists review without publishing payment or exposing private evidence', async () => {
    const create = gateway.createCardCharge.bind(gateway)
    gateway.createCardCharge = async (input) => ({
      ...(await create(input)),
      providerPaymentId: '391',
    })
    gateway.observeCreatedCharge = async (input) => ({
      providerPaymentId: input.id,
      localReference: null,
      method: 'CREDIT_CARD',
      currency: 'BRL',
      amountInCents: BigInt(baseCard.amountInCents),
      status: 'PAID',
      paidAt: null,
      reviewReason: 'MANUAL_SETTLEMENT',
    })
    const view = await service.execute(baseCard)
    expect(view.status).toBe('PENDING')
    expect((await repo.findById(view.id))?.providerFinancialReview?.occurrences[0]?.reason).toBe(
      'MANUAL_SETTLEMENT',
    )
    expect(view.metadata).not.toHaveProperty('providerFinancialReview')
    expect(repo.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(0)
    expect(gateway.cardCreatedCount).toBe(1)
  })

  test('card identity is durable before settlement GET and a concurrent refund wins over the older paid read', async () => {
    const observe = gateway.observeCreatedCharge.bind(gateway)
    gateway.observeCreatedCharge = async (input) => {
      const proof = await observe(input)
      const current = await repo.findByProviderPaymentId(gateway.provider, input.id)
      expect(current?.providerCreation?.state).toBe('CONFIRMED')
      expect(current?.status).toBe('PENDING')
      expect(current?.card?.token).toBeUndefined()
      if (!current || !proof.paidAt) throw new Error('Missing retained fixture source')
      current.markPaid(proof.paidAt)
      current.refund({ providerRefundId: 'controlled-refund', refundedAt: new Date() })
      await repo.save(current)
      return proof
    }
    const view = await service.execute(baseCard)
    expect(view.status).toBe('REFUNDED')
    expect((await repo.findById(view.id))?.status).toBe('REFUNDED')
    expect(gateway.cardCreatedCount).toBe(1)
    expect(repo.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
  })

  test('a delayed local reread cannot apply an expired card settlement observation', async () => {
    const originalNow = Date.now
    let now = originalNow(),
      delayed = false
    const find = repo.findById.bind(repo)
    const observe = gateway.observeCreatedCharge.bind(gateway)
    gateway.observeCreatedCharge = async (input) => {
      const proof = await observe(input)
      delayed = true
      return proof
    }
    repo.findById = async (id) => {
      if (delayed) {
        now += 15_000
        delayed = false
      }
      return find(id)
    }
    Date.now = () => now
    try {
      const view = await service.execute(baseCard)
      expect(view.status).toBe('PENDING')
      expect(repo.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(0)
    } finally {
      Date.now = originalNow
    }
  })

  test.each([
    'MISSING_DATE',
    'UNAVAILABLE',
    'OTHER_AMOUNT',
    'REFUNDED',
  ] as const)('paid one-step response without current settlement proof remains pending (%s)', async (reason) => {
    const observe = gateway.observeCreatedCharge.bind(gateway)
    gateway.observeCreatedCharge = async (input) => {
      if (reason === 'UNAVAILABLE') throw new Error('Controlled provider read failure')
      const actual = await observe(input)
      return {
        ...actual,
        ...(reason === 'MISSING_DATE' ? { paidAt: null } : {}),
        ...(reason === 'OTHER_AMOUNT' ? { amountInCents: 1n } : {}),
        ...(reason === 'REFUNDED' ? { status: 'REFUNDED' as const } : {}),
      }
    }
    const view = await service.execute(baseCard)
    expect(view.status).toBe('PENDING')
    expect((await repo.findById(view.id))?.providerCreation?.state).toBe('CONFIRMED')
    expect((await service.execute(baseCard)).id).toBe(view.id)
    expect(gateway.cardCreatedCount).toBe(1)
    expect(repo.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(0)
  })

  test('a paid card response with another total cannot authorize the original amount', async () => {
    const create = gateway.createCardCharge.bind(gateway)
    gateway.createCardCharge = async (input) => ({ ...(await create(input)), totalInCents: 1n })
    const view = await service.execute(baseCard)
    expect(view.status).toBe('PENDING')
    expect(repo.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(0)
    expect((await repo.findById(view.id))?.metadata.amountMismatch).toBeDefined()
  })

  test('cartão em análise (waiting) → permanece PENDING', async () => {
    gateway.cardStatus = 'PENDING'
    const view = await service.execute(baseCard)

    expect(view.status).toBe('PENDING')
    expect(view.card).toBeDefined()
  })

  test('é idempotente: mesma chave+payload não cobra de novo', async () => {
    const first = await service.execute(baseCard)
    const second = await service.execute(baseCard)

    expect(second.id).toBe(first.id)
    expect(gateway.cardCreatedCount).toBe(1)
  })

  test('IGNORA o modo assíncrono: cartão é sempre cobrado na request', async () => {
    const asyncService = buildService(true)
    const view = await asyncService.execute(baseCard)

    expect(view.status).toBe('PAID')
    expect(view.card).toBeDefined()
    expect(gateway.cardCreatedCount).toBe(1)
  })

  test('aceita cartão SEM data de nascimento (a Efí não exige birth no one-step)', async () => {
    const { birth: _drop, ...customer } = baseCard.customer!
    const view = await service.execute({ ...baseCard, customer })
    expect(view.status).toBe('PAID')
    expect(view.card).toBeDefined()
    expect(gateway.cardCreatedCount).toBe(1)
  })

  test('aceita cartão SEM endereço de cobrança (a Efí não exige billing_address)', async () => {
    const { address: _drop, ...customer } = baseCard.customer!
    const view = await service.execute({ ...baseCard, customer })
    expect(view.status).toBe('PAID')
    expect(view.card).toBeDefined()
    expect(gateway.cardCreatedCount).toBe(1)
  })
})

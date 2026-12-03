import { describe, expect, test } from 'bun:test'
import { paymentWasNotCreated } from '../../src/application/payment-creation-outcome'
import type { ProcessPaymentCommand } from '../../src/application/process-payment/process-payment.command'
import { ProcessPaymentService } from '../../src/application/process-payment/process-payment.service'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import {
  IdempotencyConflictError,
  IdempotencyInFlightError,
} from '../../src/domain/payment/payment.errors'
import {
  FakePixGateway,
  InMemoryIdempotencyStore,
  InMemoryPaymentRepository,
  silentLogger,
} from '../fakes/in-memory'

const methods = ['PIX', 'BOLETO', 'CREDIT_CARD'] as const
function fixture(method: ProcessPaymentCommand['method']) {
  const repo = new InMemoryPaymentRepository()
  const gateway = new FakePixGateway()
  const idempotency = new InMemoryIdempotencyStore()
  const command: ProcessPaymentCommand = {
    consumerId: 'funnel',
    idempotencyKey: crypto.randomUUID(),
    requestHash: `original-${method}`,
    amountInCents: 2700,
    method,
    card: { token: 'transient-secret-token', brand: 'visa', last4: '4242', installments: 1 },
    customer: {
      name: 'Controlled buyer',
      email: 'controlled@example.invalid',
      document: '52998224725',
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
  const service = new ProcessPaymentService(
    repo,
    gateway,
    idempotency,
    {
      pixKey: 'controlled-key',
      idempotencyTtlSeconds: 3600,
      idempotencyInFlightTtlSeconds: 120,
      asyncChargeCreation: false,
      boletoDefaultExpiresDays: 3,
    },
    silentLogger,
  )
  const effectCount = () =>
    gateway.createdCount + gateway.boletoCreatedCount + gateway.cardCreatedCount
  async function expire() {
    idempotency.clockSkewMs += 3_601_000
    await idempotency.cleanupExpired()
  }
  function afterEffect(effect: (paymentId: string, providerPaymentId: string) => Promise<void>) {
    if (method === 'PIX') {
      const create = gateway.createPixCharge.bind(gateway)
      gateway.createPixCharge = async (input) => {
        const response = await create(input)
        await effect(input.paymentId, response.providerPaymentId)
        return response
      }
    }
    if (method === 'BOLETO') {
      const create = gateway.createBoletoCharge.bind(gateway)
      gateway.createBoletoCharge = async (input) => {
        const response = await create(input)
        await effect(input.paymentId, response.providerPaymentId)
        return response
      }
    }
    if (method === 'CREDIT_CARD') {
      const create = gateway.createCardCharge.bind(gateway)
      gateway.createCardCharge = async (input) => {
        const response = await create(input)
        await effect(input.paymentId, response.providerPaymentId)
        return response
      }
    }
  }
  function loseResponse() {
    afterEffect(async () => {
      throw new Error('Controlled lost response')
    })
  }
  return {
    repo,
    gateway,
    idempotency,
    command,
    service,
    effectCount,
    expire,
    loseResponse,
    afterEffect,
  }
}

describe.each(methods)('durable synchronous source: %s', (method) => {
  test('lost provider response and removed HTTP reservation preserve one unknown operation', async () => {
    const f = fixture(method)
    f.loseResponse()
    const original = await f.service.execute(f.command)
    expect(original.status).toBe('PENDING')
    expect((await f.repo.findById(original.id))?.providerCreation?.state).toBe('UNKNOWN')
    await f.expire()
    const replay = await f.service.execute(f.command)
    expect(replay.id).toBe(original.id)
    expect(f.effectCount()).toBe(1)
    await f.expire()
    const conflict = await f.service
      .execute({ ...f.command, requestHash: 'changed-body', amountInCents: 3000 })
      .catch((error) => error)
    expect(conflict).toBeInstanceOf(IdempotencyConflictError)
    expect(paymentWasNotCreated(conflict)).toBe(false)
    expect(f.effectCount()).toBe(1)
    expect(f.repo.byId.size).toBe(1)
  })

  test('failed draft write without an authoritative outcome stays fenced after TTL', async () => {
    const f = fixture(method)
    const save = f.repo.save.bind(f.repo)
    let failed = false
    f.repo.save = async (value) => {
      if (!failed) {
        failed = true
        throw new Error('Controlled before insert')
      }
      await save(value)
    }
    await expect(f.service.execute(f.command)).rejects.toThrow('Controlled before insert')
    expect(f.effectCount()).toBe(0)
    expect(f.repo.byId.size).toBe(0)
    await f.expire()
    await expect(f.service.execute(f.command)).rejects.toBeInstanceOf(IdempotencyInFlightError)
    expect(f.effectCount()).toBe(0)
    expect(f.repo.byId.size).toBe(0)
  })

  test('loss after the draft commit resumes the same identity, without completing an unstarted operation', async () => {
    const f = fixture(method)
    const save = f.repo.save.bind(f.repo)
    let failed = false
    f.repo.save = async (value) => {
      await save(value)
      if (!failed) {
        failed = true
        throw new Error('Controlled after draft commit')
      }
    }
    await expect(f.service.execute(f.command)).rejects.toThrow('Controlled after draft commit')
    const draft = [...f.repo.byId.values()][0]
    if (!draft) throw new Error('Missing durable draft')
    expect(draft?.providerCreation?.state).toBe('PREPARED')
    expect(f.effectCount()).toBe(0)
    const resumed = await f.service.execute(f.command)
    expect(resumed.id).toBe(draft.id)
    expect(f.effectCount()).toBe(1)
    const persisted = await f.repo.findById(resumed.id)
    if (!persisted) throw new Error('Missing persisted source')
    expect(
      JSON.stringify(persisted.toSnapshot(), (_, value) =>
        typeof value === 'bigint' ? value.toString() : value,
      ),
    ).not.toContain('transient-secret-token')
  })

  test('loss after permission commits remains uncertain and never sends a replacement', async () => {
    const f = fixture(method)
    const save = f.repo.save.bind(f.repo)
    let failed = false
    f.repo.save = async (value) => {
      await save(value)
      if (!failed && value.providerCreation?.state === 'EXECUTING') {
        failed = true
        throw new Error('Controlled after permission commit')
      }
    }
    const original = await f.service.execute(f.command)
    expect((await f.repo.findById(original.id))?.providerCreation?.state).toBe('UNKNOWN')
    expect(f.effectCount()).toBe(0)
    await f.expire()
    expect((await f.service.execute(f.command)).id).toBe(original.id)
    expect(f.effectCount()).toBe(0)
  })

  test('failed confirmation save after a remote effect cannot trigger another creation', async () => {
    const f = fixture(method)
    const save = f.repo.save.bind(f.repo)
    let failed = false
    f.repo.save = async (value) => {
      if (!failed && value.providerCreation?.state === 'CONFIRMED') {
        failed = true
        throw new Error('Controlled before result commit')
      }
      await save(value)
    }
    const original = await f.service.execute(f.command)
    expect(original.status).toBe('PENDING')
    expect(f.effectCount()).toBe(1)
    expect((await f.repo.findById(original.id))?.providerCreation?.state).toBe('UNKNOWN')
    await f.expire()
    expect((await f.service.execute(f.command)).id).toBe(original.id)
    expect(f.effectCount()).toBe(1)
  })

  test('failure to complete HTTP idempotency after confirmation cannot repeat the effect', async () => {
    const f = fixture(method)
    const complete = f.idempotency.complete.bind(f.idempotency)
    f.idempotency.complete = async () => {
      throw new Error('Controlled idempotency write failure')
    }
    await expect(f.service.execute(f.command)).rejects.toThrow(
      'Controlled idempotency write failure',
    )
    expect(f.effectCount()).toBe(1)
    f.idempotency.complete = complete
    await f.expire()
    const view = await f.service.execute(f.command)
    expect((await f.repo.findById(view.id))?.providerCreation?.state).toBe('CONFIRMED')
    expect(f.effectCount()).toBe(1)
  })

  test.each([
    'absent',
    'different',
  ] as const)('in-flight source without the same durable request hash stays fenced: %s', async (proof) => {
    const f = fixture(method)
    f.idempotency.complete = async () => {
      throw new Error('Controlled idempotency write failure')
    }
    await expect(f.service.execute(f.command)).rejects.toThrow(
      'Controlled idempotency write failure',
    )
    const stored = [...f.repo.byId.values()][0]
    if (!stored) throw new Error('Missing source')
    const original = await f.repo.findById(stored.id)
    if (!original) throw new Error('Missing aggregate')
    const snapshot = original.toSnapshot()
    if (proof === 'absent') snapshot.providerCreation = undefined
    else if (snapshot.providerCreation) snapshot.providerCreation.requestHash = 'another-request'
    const unrelated = PaymentAggregate.restore(snapshot)
    f.repo.findByIdempotencyKey = async () => unrelated
    await f.expire()
    await expect(f.service.execute(f.command)).rejects.toBeInstanceOf(IdempotencyInFlightError)
    expect(f.effectCount()).toBe(1)
  })

  test('a concurrent retry after lease expiry observes the running source without sending', async () => {
    const f = fixture(method)
    let entered!: () => void, release!: () => void
    const executing = new Promise<void>((resolve) => {
      entered = resolve
    })
    const finish = new Promise<void>((resolve) => {
      release = resolve
    })
    f.afterEffect(async () => {
      entered()
      await finish
    })
    const first = f.service.execute(f.command)
    await executing
    try {
      await f.expire()
      const concurrent = await f.service.execute(f.command)
      expect(concurrent.status).toBe('PENDING')
      expect((await f.repo.findById(concurrent.id))?.providerCreation?.state).toBe('EXECUTING')
      expect(f.effectCount()).toBe(1)
    } finally {
      release()
    }
    const final = await first
    expect((await f.repo.findById(final.id))?.providerCreation?.state).toBe('CONFIRMED')
    expect(f.effectCount()).toBe(1)
    expect(f.repo.byId.size).toBe(1)
  })

  test('a late creation response preserves a concurrent confirmed refund', async () => {
    const f = fixture(method)
    f.afterEffect(async (id, externalId) => {
      const current = await f.repo.findById(id)
      if (!current) throw new Error('Missing source during callback')
      current.registerProviderCharge({ providerPaymentId: externalId })
      current.markPaid()
      current.refund({ refundedAt: new Date(), providerRefundId: 'controlled-refund' })
      await f.repo.save(current)
    })
    const result = await f.service.execute(f.command)
    expect(result.status).toBe('REFUNDED')
    expect((await f.repo.findById(result.id))?.status).toBe('REFUNDED')
    expect(f.effectCount()).toBe(1)
    expect(f.repo.outbox.filter((event) => event.eventName === 'payment.paid')).toHaveLength(1)
    expect(f.repo.outbox.filter((event) => event.eventName === 'payment.refunded')).toHaveLength(1)
  })
})

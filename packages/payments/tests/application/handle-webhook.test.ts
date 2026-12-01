import { beforeEach, describe, expect, test } from 'bun:test'
import { GetPaymentService } from '../../src/application/get-payment/get-payment.service'
import { HandleProviderWebhookService } from '../../src/application/handle-provider-webhook/handle-provider-webhook.service'
import type { ProcessPaymentCommand } from '../../src/application/process-payment/process-payment.command'
import { ProcessPaymentService } from '../../src/application/process-payment/process-payment.service'
import {
  FakePixGateway,
  InMemoryIdempotencyStore,
  InMemoryPaymentRepository,
  InMemoryWebhookInbox,
  silentLogger,
} from '../fakes/in-memory'

describe('HandleProviderWebhookService (Pix)', () => {
  let repo: InMemoryPaymentRepository
  let gateway: FakePixGateway
  let webhook: HandleProviderWebhookService
  let getPayment: GetPaymentService
  let paymentId: string
  let txid: string

  const command: ProcessPaymentCommand = {
    consumerId: 'sys-a',
    idempotencyKey: 'idem-87654321',
    requestHash: 'hash-A',
    amountInCents: 1000,
    method: 'PIX',
  }

  beforeEach(async () => {
    repo = new InMemoryPaymentRepository()
    gateway = new FakePixGateway()
    const inbox = new InMemoryWebhookInbox()
    getPayment = new GetPaymentService(repo)
    webhook = new HandleProviderWebhookService(repo, gateway, inbox, silentLogger)

    const process = new ProcessPaymentService(
      repo,
      gateway,
      new InMemoryIdempotencyStore(),
      {
        pixKey: 'pix@loja.com',
        idempotencyTtlSeconds: 3600,
        idempotencyInFlightTtlSeconds: 120,
        asyncChargeCreation: false,
        boletoDefaultExpiresDays: 3,
      },
      silentLogger,
    )
    const view = await process.execute(command)
    paymentId = view.id
    txid = view.pix!.txid
    gateway.observeCreatedCharge = async ({ id }) => {
      const retained = gateway.creationChargeObservations.get(id)
      if (!retained) throw new Error('No created source for this fixture')
      const current = await gateway.getPixCharge(id)
      return {
        ...retained,
        status: current.status,
        amountInCents: current.amountInCents,
        paidAt: current.paidAt ?? null,
      }
    }
  })

  test('confirma o pagamento ao receber webhook de Pix pago', async () => {
    gateway.chargeStatus = 'PAID'
    await webhook.execute({ items: [{ txid, endToEndId: 'E2E-1' }] })

    const view = await getPayment.execute('sys-a', paymentId)
    expect(view.status).toBe('PAID')
    expect(view.paidAt).not.toBeNull()
    expect(repo.outbox.some((e) => e.eventName === 'payment.paid')).toBe(true)
  })

  test('ignora webhook duplicado (mesmo e2eId)', async () => {
    gateway.chargeStatus = 'PAID'
    await webhook.execute({ items: [{ txid, endToEndId: 'E2E-1' }] })
    await webhook.execute({ items: [{ txid, endToEndId: 'E2E-1' }] })

    const paidEvents = repo.outbox.filter((e) => e.eventName === 'payment.paid')
    expect(paidEvents).toHaveLength(1)
  })

  test('a processed e2eId cannot hide a later native refund warning', async () => {
    gateway.chargeStatus = 'PAID'
    await webhook.execute({ items: [{ txid, endToEndId: 'E2E-1' }] })
    const observe = gateway.observeCreatedCharge.bind(gateway)
    let reads = 0
    gateway.observeCreatedCharge = async (input) => {
      reads++
      return { ...(await observe(input)), paidAt: null, reviewReason: 'REFUND_OBSERVED' }
    }
    expect(await webhook.execute({ items: [{ txid, endToEndId: 'E2E-1' }] })).toEqual({
      kind: 'REVIEW',
      reason: 'REFUND_REQUIRES_REVIEW',
    })
    expect(reads).toBe(1)
    expect(repo.outbox.filter((e) => e.eventName === 'payment.paid')).toHaveLength(1)
  })

  test('não confirma se a cobrança ainda não está paga na fonte', async () => {
    gateway.chargeStatus = 'PENDING'
    await webhook.execute({ items: [{ txid, endToEndId: 'E2E-2' }] })

    const view = await getPayment.execute('sys-a', paymentId)
    expect(view.status).toBe('PENDING')
  })

  test('NÃO marca pago se o valor pago divergir do cobrado (amount mismatch)', async () => {
    gateway.chargeStatus = 'PAID'
    gateway.overrideAmountInCents = 999n // diferente do cobrado (1000)
    await webhook.execute({ items: [{ txid, endToEndId: 'E2E-MM' }] })

    expect((await getPayment.execute('sys-a', paymentId)).status).toBe('PENDING')
    // Flag DURÁVEL p/ revisão manual: alimenta o contador amountMismatchPending
    // do /metrics//ops e aparece no detalhe do pagamento no admin.
    const payment = await repo.findById(paymentId)
    expect(payment?.metadata.amountMismatch).toMatchObject({
      expected: '1000',
      got: '999',
    })
    // Sem evento: o pagamento não confirmou nada.
    expect(repo.outbox.some((e) => e.eventName === 'payment.paid')).toBe(false)
  })

  test('flag de mismatch é idempotente (reprocessar não re-salva nem muda o `at`)', async () => {
    gateway.chargeStatus = 'PAID'
    gateway.overrideAmountInCents = 999n
    await webhook.execute({ items: [{ txid, endToEndId: 'E2E-MM-1' }] })
    const first = (await repo.findById(paymentId))?.metadata.amountMismatch
    // Nova notificação (outro eventId) do MESMO mismatch → no-op no flag.
    await webhook.execute({ items: [{ txid, endToEndId: 'E2E-MM-2' }] })
    const second = (await repo.findById(paymentId))?.metadata.amountMismatch
    expect(second).toEqual(first)
  })

  test('evento não-pago não consome o dedupe: reentrega quando vira pago reprocessa', async () => {
    // 1ª entrega: cobrança ainda PENDING → não confirma, não consome o token.
    gateway.chargeStatus = 'PENDING'
    await webhook.execute({ items: [{ txid, endToEndId: 'E2E-RP' }] })
    expect((await getPayment.execute('sys-a', paymentId)).status).toBe('PENDING')

    // 2ª entrega do MESMO evento, agora pago → reprocessa e confirma.
    gateway.chargeStatus = 'PAID'
    await webhook.execute({ items: [{ txid, endToEndId: 'E2E-RP' }] })
    expect((await getPayment.execute('sys-a', paymentId)).status).toBe('PAID')
  })

  test('isolamento por item: um item que falha não aborta os demais', async () => {
    gateway.chargeStatus = 'PAID'
    gateway.failGetChargeTxids.add('txid-ruim')
    await webhook.execute({
      items: [
        { txid: 'txid-ruim', endToEndId: 'E2E-BAD' }, // getPixCharge lança
        { txid, endToEndId: 'E2E-OK' }, // ainda deve ser processado
      ],
    })

    expect((await getPayment.execute('sys-a', paymentId)).status).toBe('PAID')
  })
})

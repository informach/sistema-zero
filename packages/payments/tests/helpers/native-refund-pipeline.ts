import { expect } from 'bun:test'
import { Elysia } from 'elysia'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { HandleBoletoNotificationService } from '../../src/application/handle-boleto-notification/handle-boleto-notification.service'
import { HandleProviderWebhookService } from '../../src/application/handle-provider-webhook/handle-provider-webhook.service'
import { ReceiveProviderNotificationService } from '../../src/application/receive-provider-notification/receive-provider-notification.service'
import { PaymentAggregate } from '../../src/domain/payment/payment.aggregate'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import { EfiClient } from '../../src/infrastructure/gateways/efi/efi.client'
import { EfiPaymentGateway } from '../../src/infrastructure/gateways/efi/efi.gateway'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import type { DrizzlePaymentRepository } from '../../src/infrastructure/persistence/drizzle/payment.repository'
import { DrizzleProviderNotificationQueue } from '../../src/infrastructure/persistence/drizzle/provider-notification-queue.repository'
import { DrizzleWebhookInbox } from '../../src/infrastructure/persistence/drizzle/webhook-inbox.repository'
import { InMemoryRateLimiter } from '../../src/infrastructure/security/rate-limiter'
import { ProviderNotificationWorker } from '../../src/infrastructure/workers/provider-notification-worker'
import { webhooksRoutes } from '../../src/interfaces/http/routes/webhooks.routes'
import { silentLogger } from '../fakes/in-memory'

export type NativeRefundMode =
  | 'FULL'
  | 'PARTS'
  | 'RECEIPTS'
  | 'PARTIAL'
  | 'COMPLETED_PARTIAL'
  | 'PENDING'
  | 'REJECTED'
  | 'UNDATED'
  | 'FUTURE'
  | 'DUPLICATE'
  | 'PAID'

export async function nativeRefundPipelineFixture(input: {
  conn: DbConnection
  repository: DrizzlePaymentRepository
  mode: NativeRefundMode
  alreadyPaid?: boolean
  payment?: PaymentAggregate
}) {
  assertDisposableEnvironment(process.env)
  const { conn, repository, mode, alreadyPaid = true } = input
  const paidAt = input.payment?.paidAt ?? new Date(Date.now() - 20_000),
    refundedAt = new Date(Date.now() - 5000)
  const payment =
    input.payment ??
    PaymentAggregate.create({
      consumerId: 'funnel',
      amount: Money.fromCents(1000),
      method: PaymentMethod.pix(),
      idempotencyKey: IdempotencyKey.create(crypto.randomUUID()),
      metadata: { privateContact: 'never-publish@example.invalid' },
    })
  const txid = payment.id.replaceAll('-', '')
  if (!input.payment) {
    payment.registerProviderCharge({ providerPaymentId: txid, txid })
    if (alreadyPaid) payment.markPaid(paidAt)
    await repository.save(payment)
  } else if (
    payment.txid !== txid ||
    payment.method.type !== 'PIX' ||
    payment.amount.amountInCents !== 1000n
  ) {
    throw new Error('Expected an owned 10-real Pix fixture')
  }
  const control: {
    mode: NativeRefundMode
    failOn: number | null
    beforeRead?: (read: number) => Promise<void>
  } = { mode, failOn: null }
  const calls: Array<{ method: string; path: string }> = []
  let reads = 0
  const raw = () => {
    const refunds = [
      {
        id: 'externalRefund1',
        rtrId: `D12345678202009091000${txid.slice(0, 10)}1`,
        valor:
          control.mode === 'PARTIAL' || control.mode === 'COMPLETED_PARTIAL'
            ? '1.00'
            : control.mode === 'PARTS' ||
                control.mode === 'DUPLICATE' ||
                control.mode === 'RECEIPTS'
              ? '5.00'
              : '10.00',
        status:
          control.mode === 'PENDING'
            ? 'EM_PROCESSAMENTO'
            : control.mode === 'REJECTED'
              ? 'NAO_REALIZADO'
              : 'DEVOLVIDO',
        horario: {
          solicitacao: new Date(refundedAt.getTime() - 1000).toISOString(),
          ...(['PENDING', 'REJECTED', 'UNDATED'].includes(control.mode)
            ? {}
            : {
                liquidacao:
                  control.mode === 'FUTURE'
                    ? new Date(Date.now() + 86_400_000).toISOString()
                    : refundedAt.toISOString(),
              }),
        },
      },
    ]
    if (control.mode === 'PARTS' || control.mode === 'DUPLICATE')
      refunds.push({
        ...refunds[0]!,
        id: control.mode === 'DUPLICATE' ? refunds[0]!.id : 'externalRefund2',
        rtrId: `D12345678202009091000${txid.slice(0, 10)}2`,
      })
    if (control.mode === 'COMPLETED_PARTIAL')
      refunds.push({
        ...refunds[0]!,
        id: 'externalRefund2',
        rtrId: `D12345678202009091000${txid.slice(0, 10)}2`,
        valor: '9.00',
        horario: {
          solicitacao: new Date(refundedAt.getTime() + 500).toISOString(),
          liquidacao: new Date(refundedAt.getTime() + 1000).toISOString(),
        },
      })
    const pix = [
      {
        txid,
        endToEndId: `E12345678202009091221${txid.slice(0, 10)}1`,
        valor: control.mode === 'RECEIPTS' ? '5.00' : '10.00',
        horario: paidAt.toISOString(),
        ...(control.mode === 'PAID' ? {} : { devolucoes: refunds }),
      },
    ]
    if (control.mode === 'RECEIPTS')
      pix.push({
        ...pix[0]!,
        endToEndId: `E12345678202009091221${txid.slice(0, 10)}2`,
        devolucoes: [{ ...refunds[0]!, rtrId: `D12345678202009091000${txid.slice(0, 10)}2` }],
      })
    return {
      txid,
      status: 'CONCLUIDA',
      valor: { original: '10.00' },
      pix,
      devedor: { nome: 'never-serialize-native-contact' },
    }
  }
  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      const url = new URL(String(input)),
        method = init?.method ?? 'GET'
      calls.push({ method, path: url.pathname })
      if (url.origin !== 'https://pix-h.api.efipay.com.br')
        throw new Error('Unexpected controlled transport origin')
      if (url.pathname === '/oauth/token' && method === 'POST')
        return Response.json({ access_token: 'controlled-token' })
      if (url.pathname === `/v2/cob/${txid}` && method === 'GET') {
        const read = ++reads
        await control.beforeRead?.(read)
        if (control.failOn === read)
          return Response.json({ nome: 'controlled_outage' }, { status: 503 })
        return Response.json(raw())
      }
      throw new Error('Unexpected native command; this pipeline must only read resources')
    },
    { preconnect: () => {} },
  )
  const gateway = new EfiPaymentGateway(
    new EfiClient({
      clientId: 'controlled',
      clientSecret: 'controlled',
      cert: 'controlled',
      key: 'controlled',
      sandbox: true,
      maxRetries: 0,
      requestTimeoutMs: 1000,
      totalBudgetMs: 1000,
    }),
  )
  const queue = new DrizzleProviderNotificationQueue(conn.db),
    inbox = new DrizzleWebhookInbox(conn.db)
  const app = new Elysia().use(
    webhooksRoutes({
      receiveProviderNotification: new ReceiveProviderNotificationService(queue),
      logger: silentLogger,
      webhookSecret: 'controlled-webhook-secret',
      rateLimiter: new InMemoryRateLimiter(1000),
    }),
  )
  const worker = () =>
    new ProviderNotificationWorker(
      queue,
      new HandleBoletoNotificationService(repository, gateway, inbox, silentLogger),
      silentLogger,
      undefined,
      new HandleProviderWebhookService(repository, gateway, inbox, silentLogger),
    )
  const notify = async () => {
    const response = await app.handle(
      new Request('http://localhost/webhooks/efi/pix', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-webhook-token': 'controlled-webhook-secret',
        },
        body: JSON.stringify({
          pix: [{ txid, endToEndId: `forged-callback-${txid}`, valor: '999999.99' }],
        }),
      }),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ received: true })
  }
  const counts = async () =>
    (
      await conn.sql`select
  count(*) filter(where event_name='payment.paid')::int paid,
  count(*) filter(where event_name='payment.refunded')::int refunded from payments.outbox`
    )[0]
  return {
    payment,
    txid,
    gateway,
    queue,
    control,
    calls,
    refundedAt,
    worker,
    notify,
    counts,
    reads: () => reads,
  }
}

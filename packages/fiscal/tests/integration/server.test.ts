import { describe, expect, test } from 'bun:test'
import { signHmac } from '@sistemazero/core/security'
import { HandlePaymentWebhookService } from '../../src/application/handle-payment-webhook/handle-payment-webhook.service'
import { createServer } from '../../src/interfaces/http/server'
import {
  FakeCatalogClient,
  FakePaymentsClient,
  InMemoryInvoiceRepository,
  InMemoryProcessedWebhookStore,
  paidSnapshot,
  silentLogger,
} from '../fakes/in-memory'

const SECRET = 's'.repeat(32)

function build(opts: { secret?: string; metricsToken?: string } = {}) {
  const invoices = new InMemoryInvoiceRepository()
  const payments = new FakePaymentsClient()
  const catalog = new FakeCatalogClient()
  const processedWebhooks = new InMemoryProcessedWebhookStore()
  const handleWebhook = new HandlePaymentWebhookService(
    invoices,
    payments,
    catalog,
    {
      ambiente: 'producao-restrita',
      serviceDescPrefix: 'Treinamento on-line',
      defaultGuaranteeDays: 7,
      emitBufferHours: 12,
      cancelWindowDays: 180,
    },
    silentLogger,
  )
  const app = createServer({
    logger: silentLogger,
    handleWebhook,
    processedWebhooks,
    invoices,
    payments,
    catalog,
    ambiente: 'producao-restrita',
    serviceDescPrefix: 'Treinamento on-line',
    webhookHmacSecret: opts.secret,
    webhookToleranceSeconds: 300,
    webhookProcessingStaleMs: 60_000,
    metricsToken: opts.metricsToken,
    readiness: async () => {},
  })
  return { app, invoices, payments, catalog, processedWebhooks }
}

/** Reproduz a entrega do payments: corpo {id,event,data} + x-signature t=,v1= (HMAC do corpo). */
function delivery(
  body: Record<string, unknown>,
  opts: { deliveryId?: string; secret?: string } = {},
) {
  const raw = JSON.stringify(body)
  const ts = Math.floor(Date.now() / 1000)
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    // O Payments manda no cabeçalho o MESMO id do corpo assinado.
    'x-delivery-id': opts.deliveryId ?? (typeof body.id === 'string' ? body.id : 'del-1'),
  }
  if (opts.secret) headers['x-signature'] = `t=${ts},v1=${signHmac(opts.secret, raw, ts)}`
  return new Request('http://localhost/webhooks/payments', { method: 'POST', headers, body: raw })
}

const PAID_BODY = { id: 'evt-1', event: 'payment.paid', data: { paymentId: 'pay-1' } }

describe('POST /webhooks/payments', () => {
  test('assinatura válida → 200 e nota agendada; marca dedupe', async () => {
    const { app, invoices, payments, catalog, processedWebhooks } = build({ secret: SECRET })
    payments.set(paidSnapshot())
    catalog.set({ id: 'offer-1', name: 'O', productName: 'Curso', guaranteeDays: 7 })

    const res = await app.handle(delivery(PAID_BODY, { secret: SECRET }))
    expect(res.status).toBe(200)
    expect(await invoices.findActiveByPaymentId('pay-1')).not.toBeNull()
    // Dedupe keyed no id do corpo ASSINADO (`evt-1`), não no x-delivery-id do header.
    expect(await processedWebhooks.isProcessed('evt-1')).toBe(true)
  })

  test('sem/errada assinatura → 401 (com secret configurado)', async () => {
    const { app } = build({ secret: SECRET })
    const missing = await app.handle(delivery(PAID_BODY))
    expect(missing.status).toBe(401)
    const wrong = await app.handle(delivery(PAID_BODY, { secret: 'x'.repeat(32) }))
    expect(wrong.status).toBe(401)
  })

  test('timestamp expirado (fora da tolerância) e header malformado → 401', async () => {
    const { app } = build({ secret: SECRET })
    const raw = JSON.stringify(PAID_BODY)

    // Assinatura válida MAS com ts de 1h atrás (tolerância = 300s) → replay barrado.
    const oldTs = Math.floor(Date.now() / 1000) - 3600
    const expired = await app.handle(
      new Request('http://localhost/webhooks/payments', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-delivery-id': 'evt-1',
          'x-signature': `t=${oldTs},v1=${signHmac(SECRET, raw, oldTs)}`,
        },
        body: raw,
      }),
    )
    expect(expired.status).toBe(401)

    // Header sem t=/v1= (garbage).
    const malformed = await app.handle(
      new Request('http://localhost/webhooks/payments', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-delivery-id': 'evt-1',
          'x-signature': 'lixo',
        },
        body: raw,
      }),
    )
    expect(malformed.status).toBe(401)
  })

  test('cabeçalho x-delivery-id diferente do id ASSINADO do corpo → 400 e nada processado', async () => {
    const { app, invoices, payments, catalog, processedWebhooks } = build({ secret: SECRET })
    payments.set(paidSnapshot())
    catalog.set({ id: 'offer-1', name: 'O', productName: 'C', guaranteeDays: 7 })

    // A mesma notícia assinada (id 'evt-1' no corpo) com outro id no cabeçalho, que não é
    // assinado: é outra entrega se passando por esta.
    const forged = await app.handle(delivery(PAID_BODY, { secret: SECRET, deliveryId: 'header-B' }))
    expect(forged.status).toBe(400)
    expect((await forged.json()) as Record<string, unknown>).toMatchObject({
      code: 'DELIVERY_ID_MISMATCH',
    })
    expect(invoices.invoices.size).toBe(0)
    expect(await processedWebhooks.isProcessed('evt-1')).toBe(false)
    expect(await processedWebhooks.isProcessed('header-B')).toBe(false)

    // A entrega verdadeira passa e a repetição dela é dedupada pelo id do corpo.
    expect((await app.handle(delivery(PAID_BODY, { secret: SECRET }))).status).toBe(200)
    const replay = await app.handle(delivery(PAID_BODY, { secret: SECRET }))
    expect((await replay.json()) as Record<string, unknown>).toMatchObject({ deduped: true })
    expect(invoices.invoices.size).toBe(1)
  })

  test('id do corpo longo demais → 400 (cortar o id juntaria entregas diferentes)', async () => {
    const { app, invoices, payments, catalog } = build({ secret: SECRET })
    payments.set(paidSnapshot())
    catalog.set({ id: 'offer-1', name: 'O', productName: 'C', guaranteeDays: 7 })
    const long = { ...PAID_BODY, id: `evt-${'x'.repeat(300)}` }
    const res = await app.handle(delivery(long, { secret: SECRET }))
    expect(res.status).toBe(400)
    expect(invoices.invoices.size).toBe(0)
  })

  test('mesma x-delivery-id duas vezes → segunda é dedupada (sem reprocessar)', async () => {
    const { app, invoices, payments, catalog } = build({ secret: SECRET })
    payments.set(paidSnapshot())
    catalog.set({ id: 'offer-1', name: 'O', productName: 'Curso', guaranteeDays: 7 })

    await app.handle(delivery(PAID_BODY, { secret: SECRET }))
    const res = await app.handle(delivery(PAID_BODY, { secret: SECRET }))
    expect(res.status).toBe(200)
    expect((await res.json()) as Record<string, unknown>).toMatchObject({ deduped: true })
    expect(invoices.invoices.size).toBe(1)
  })

  test('MP-13: a contestação no cartão (payment.refunded, cause chargeback) trata a nota como o estorno, e a reentrega é dedupada', async () => {
    const { app, invoices, payments, catalog } = build({ secret: SECRET })
    payments.set(paidSnapshot())
    catalog.set({ id: 'offer-1', name: 'O', productName: 'Curso', guaranteeDays: 7 })
    await app.handle(delivery(PAID_BODY, { secret: SECRET }))
    const chargeback = {
      id: 'evt-chargeback-1',
      event: 'payment.refunded',
      data: {
        paymentId: 'pay-1',
        consumerId: 'funnel',
        subscriptionId: null,
        refundedAt: '2026-12-20T10:00:00.000Z',
        cause: 'chargeback',
      },
    }
    const first = await app.handle(delivery(chargeback, { secret: SECRET }))
    expect(first.status).toBe(200)
    expect((await invoices.findAnyByPaymentId('pay-1'))?.status).toBe('SKIPPED')
    const again = await app.handle(delivery(chargeback, { secret: SECRET }))
    expect(again.status).toBe(200)
    expect((await again.json()) as Record<string, unknown>).toMatchObject({ deduped: true })
    expect(invoices.invoices.size).toBe(1)
  })

  test('payments fora do ar → 502 e dedupe NÃO marcado (re-entrega reprocessa)', async () => {
    const { app, payments, processedWebhooks } = build({ secret: SECRET })
    payments.failWith = new Error('down')

    const res = await app.handle(delivery(PAID_BODY, { secret: SECRET }))
    expect(res.status).toBe(502)
    expect(await processedWebhooks.isProcessed('evt-1')).toBe(false)
  })

  test('perda do lease ao finalizar → 502 para o payments reenviar', async () => {
    const { app, payments, catalog, processedWebhooks } = build({ secret: SECRET })
    payments.set(paidSnapshot())
    catalog.set({ id: 'offer-1', name: 'O', productName: 'Curso', guaranteeDays: 7 })
    // Simula a atualização condicional que não afetou nenhuma linha porque outra
    // réplica reassumiu o lease antes da confirmação final.
    processedWebhooks.markProcessed = async () => false

    const res = await app.handle(delivery(PAID_BODY, { secret: SECRET }))

    expect(res.status).toBe(502)
    expect(await processedWebhooks.isProcessed('evt-1')).toBe(false)
  })

  test('sem x-delivery-id → 400; corpo não-JSON → 400', async () => {
    const { app } = build()
    const noId = await app.handle(
      new Request('http://localhost/webhooks/payments', { method: 'POST', body: '{}' }),
    )
    expect(noId.status).toBe(400)
    const badJson = await app.handle(
      new Request('http://localhost/webhooks/payments', {
        method: 'POST',
        headers: { 'x-delivery-id': 'd-1' },
        body: 'not-json',
      }),
    )
    expect(badJson.status).toBe(400)
  })
})

describe('GET /fiscal/files/:token (capability-URL do DANFSe)', () => {
  test('token válido → PDF; token desconhecido/malformado → 404', async () => {
    const { app, invoices } = build()
    const invoice = await invoices.schedule({
      paymentId: 'pay-1',
      customer: { name: 'M', email: 'm@m.com', document: '52998224725' },
      amountInCents: 3700n,
      serviceDescription: 'Curso',
      offerId: null,
      guaranteeDays: null,
      paidAt: new Date(),
      scheduledFor: new Date(),
      ambiente: 'producao-restrita',
    })
    const token = 'a'.repeat(64)
    Object.assign(invoice, { status: 'EMITTED', pdfToken: token, claimToken: 'pdf-test-claim' })
    await invoices.storePdf(invoice.id, new TextEncoder().encode('%PDF-ok'), 'pdf-test-claim')

    const ok = await app.handle(new Request(`http://localhost/fiscal/files/${token}.pdf`))
    expect(ok.status).toBe(200)
    expect(ok.headers.get('content-type')).toBe('application/pdf')

    const unknown = await app.handle(
      new Request(`http://localhost/fiscal/files/${'b'.repeat(64)}.pdf`),
    )
    expect(unknown.status).toBe(404)
    const malformed = await app.handle(new Request('http://localhost/fiscal/files/curto.pdf'))
    expect(malformed.status).toBe(404)
  })

  test('nota CANCELLED serve o PDF com a marca d’água aplicada NA HORA (NT 008 §2.5)', async () => {
    const { PDFDocument } = await import('@cantoo/pdf-lib')
    const { app, invoices } = build()
    const invoice = await invoices.schedule({
      paymentId: 'pay-2',
      customer: { name: 'M', email: 'm@m.com', document: '52998224725' },
      amountInCents: 3700n,
      serviceDescription: 'Curso',
      offerId: null,
      guaranteeDays: null,
      paidAt: new Date(),
      scheduledFor: new Date(),
      ambiente: 'producao-restrita',
    })
    const token = 'c'.repeat(64)
    Object.assign(invoice, { status: 'EMITTED', pdfToken: token, claimToken: 'pdf-test-claim' })
    // PDF REAL mínimo (o carimbo reabre o documento antes de aplicar o overlay).
    const doc = await PDFDocument.create()
    doc.addPage([595.28, 841.89])
    const original = await doc.save()
    await invoices.storePdf(invoice.id, original, 'pdf-test-claim')
    Object.assign(invoice, { status: 'CANCELLED' })

    const res = await app.handle(new Request(`http://localhost/fiscal/files/${token}.pdf`))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('application/pdf')
    const bytes = new Uint8Array(await res.arrayBuffer())
    expect(Buffer.from(bytes.slice(0, 5)).toString('latin1')).toBe('%PDF-')
    // Carimbado ≠ original (o bytea armazenado fica intacto — overlay só no serve).
    expect(bytes.byteLength).not.toBe(original.byteLength)
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(1)
  })

  test('nota CANCELLED com PDF corrompido falha fechada (500)', async () => {
    const { app, invoices } = build()
    const invoice = await invoices.schedule({
      paymentId: 'pay-corrupted-pdf',
      customer: { name: 'M', email: 'm@m.com', document: '52998224725' },
      amountInCents: 3700n,
      serviceDescription: 'Curso',
      offerId: null,
      guaranteeDays: null,
      paidAt: new Date(),
      scheduledFor: new Date(),
      ambiente: 'producao-restrita',
    })
    const token = 'd'.repeat(64)
    Object.assign(invoice, { status: 'EMITTED', pdfToken: token, claimToken: 'pdf-test-claim' })
    await invoices.storePdf(
      invoice.id,
      new TextEncoder().encode('não sou um PDF'),
      'pdf-test-claim',
    )
    Object.assign(invoice, { status: 'CANCELLED' })

    const response = await app.handle(new Request(`http://localhost/fiscal/files/${token}.pdf`))

    expect(response.status).toBe(500)
    expect(await response.json()).toMatchObject({ error: { code: 'INTERNAL_ERROR' } })
  })
})

describe('GET /metrics', () => {
  const TOKEN = 'metrics-token-16chars'

  test('aberto sem token (dev); com token exige header válido e retorna byStatus', async () => {
    const open = build()
    expect((await open.app.handle(new Request('http://localhost/metrics'))).status).toBe(200)

    const { app, invoices } = build({ metricsToken: TOKEN })
    await invoices.schedule({
      paymentId: 'pay-1',
      customer: { name: 'M', email: 'm@m.com', document: '52998224725' },
      amountInCents: 3700n,
      serviceDescription: 'Curso',
      offerId: null,
      guaranteeDays: null,
      paidAt: new Date(),
      scheduledFor: new Date(),
      ambiente: 'producao-restrita',
    })

    expect((await app.handle(new Request('http://localhost/metrics'))).status).toBe(401)
    const ok = await app.handle(
      new Request('http://localhost/metrics', { headers: { 'x-metrics-token': TOKEN } }),
    )
    expect(ok.status).toBe(200)
    const body = (await ok.json()) as { byStatus: Record<string, number> }
    expect(body.byStatus.SCHEDULED).toBe(1)
  })
})

describe('health', () => {
  test('healthz 200; readyz 503 quando o banco falha', async () => {
    const { app } = build()
    expect((await app.handle(new Request('http://localhost/healthz'))).status).toBe(200)

    const broken = createServer({
      logger: silentLogger,
      handleWebhook: null as never,
      processedWebhooks: new InMemoryProcessedWebhookStore(),
      invoices: new InMemoryInvoiceRepository(),
      payments: new FakePaymentsClient(),
      catalog: new FakeCatalogClient(),
      ambiente: 'producao-restrita',
      serviceDescPrefix: 'Treinamento on-line',
      webhookToleranceSeconds: 300,
      webhookProcessingStaleMs: 60_000,
      readiness: async () => {
        throw new Error('db down')
      },
    })
    expect((await broken.handle(new Request('http://localhost/readyz'))).status).toBe(503)
  })
})

describe('Rotas admin (/fiscal/admin/*)', () => {
  const ADMIN = {
    'x-auth-user-role': 'admin',
    'x-auth-user-status': 'active',
    'x-auth-user-id': 'u-1',
    'x-internal-token': 'tok-interno-fiscal-16',
  }

  function buildAdmin() {
    const built = build()
    const app = createServer({
      logger: silentLogger,
      handleWebhook: null as never,
      processedWebhooks: new InMemoryProcessedWebhookStore(),
      invoices: built.invoices,
      payments: built.payments,
      catalog: built.catalog,
      ambiente: 'producao-restrita',
      serviceDescPrefix: 'Treinamento on-line',
      webhookToleranceSeconds: 300,
      webhookProcessingStaleMs: 60_000,
      requireAdminEnabled: true,
      internalToken: 'tok-interno-fiscal-16',
      readiness: async () => {},
    })
    return { app, invoices: built.invoices, payments: built.payments, catalog: built.catalog }
  }

  async function seedInvoice(invoices: InMemoryInvoiceRepository, status = 'EMITTED') {
    const invoice = await invoices.schedule({
      paymentId: crypto.randomUUID(),
      customer: { name: 'Maria', email: 'm@m.com', document: '52998224725' },
      amountInCents: 3700n,
      serviceDescription: 'Curso',
      offerId: null,
      guaranteeDays: 7,
      paidAt: new Date(),
      scheduledFor: new Date(),
      ambiente: 'producao-restrita',
    })
    Object.assign(invoice, { status, emittedAt: new Date(), accessKey: '7'.repeat(50) })
    return invoice
  }

  test('fail-closed: sem headers → 401; sem token interno → 401; role insuficiente → 403', async () => {
    const { app } = buildAdmin()
    expect((await app.handle(new Request('http://localhost/fiscal/admin/invoices'))).status).toBe(
      401,
    )
    expect(
      (
        await app.handle(
          new Request('http://localhost/fiscal/admin/invoices', {
            headers: { 'x-auth-user-role': 'admin', 'x-auth-user-status': 'active' },
          }),
        )
      ).status,
    ).toBe(401)
    expect(
      (
        await app.handle(
          new Request('http://localhost/fiscal/admin/invoices', {
            headers: { ...ADMIN, 'x-auth-user-role': 'member' },
          }),
        )
      ).status,
    ).toBe(403)
  })

  test('list com filtro de status + detalhe com timeline', async () => {
    const { app, invoices } = buildAdmin()
    const emitted = await seedInvoice(invoices, 'EMITTED')
    await seedInvoice(invoices, 'FAILED')
    await invoices.appendEvent(emitted.id, 'EMITTED', 'system', { accessKey: emitted.accessKey })

    const list = await app.handle(
      new Request('http://localhost/fiscal/admin/invoices?status=EMITTED', { headers: ADMIN }),
    )
    expect(list.status).toBe(200)
    const page = (await list.json()) as { items: Array<{ id: string }>; total: number }
    expect(page.total).toBe(1)

    const detail = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${emitted.id}`, { headers: ADMIN }),
    )
    expect(detail.status).toBe(200)
    const body = (await detail.json()) as { invoice: { amountInCents: string }; events: unknown[] }
    expect(body.invoice.amountInCents).toBe('3700')
    expect(body.events.length).toBeGreaterThan(0)
  })

  test('retry: só FAILED (409 p/ EMITTED); cancel: EMITTED/CANCEL_FAILED com motivo', async () => {
    const { app, invoices } = buildAdmin()
    const emitted = await seedInvoice(invoices, 'EMITTED')
    const failed = await seedInvoice(invoices, 'FAILED')
    const cancelFailed = await seedInvoice(invoices, 'CANCEL_FAILED')

    const retryWrong = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${emitted.id}/retry`, {
        method: 'POST',
        headers: ADMIN,
      }),
    )
    expect(retryWrong.status).toBe(409)

    const retryOk = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${failed.id}/retry`, {
        method: 'POST',
        headers: ADMIN,
      }),
    )
    expect(retryOk.status).toBe(200)
    expect((await invoices.findById(failed.id))?.status).toBe('SCHEDULED')

    // Motivo curto (< 15 = TSMotivo) → erro de validação mapeado p/ 400 (envelope
    // fixo, sem ecoar o input) pelo onError.
    const cancelNoReason = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${emitted.id}/cancel`, {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ reason: 'curto' }),
      }),
    )
    expect(cancelNoReason.status).toBe(400)

    const cancelOk = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${emitted.id}/cancel`, {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ reason: 'Erro nos dados cadastrais da nota fiscal' }),
      }),
    )
    expect(cancelOk.status).toBe(200)
    const after = await invoices.findById(emitted.id)
    expect(after?.status).toBe('CANCEL_PENDING')
    expect(after?.cancelRequestedBy).toBe('admin:u-1')

    const retryCancel = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${cancelFailed.id}/cancel`, {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ reason: 'Nova tentativa após a rejeição da Sefin' }),
      }),
    )
    expect(retryCancel.status).toBe(200)
    expect((await invoices.findById(cancelFailed.id))?.status).toBe('CANCEL_PENDING')
  })

  test('cancelamento que perde a corrida → 409 sem evento de auditoria falso', async () => {
    const { app, invoices } = buildAdmin()
    const emitted = await seedInvoice(invoices, 'EMITTED')
    invoices.requestCancel = async () => false // a transição guardada perdeu para outro ator

    const response = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${emitted.id}/cancel`, {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ reason: 'Dados cadastrais incorretos na nota fiscal' }),
      }),
    )

    expect(response.status).toBe(409)
    expect(invoices.events.some((e) => e.type === 'CANCEL_REQUESTED')).toBe(false)
  })

  test('retry e emit-now que perdem a corrida → 409 sem auditoria falsa', async () => {
    const { app, invoices } = buildAdmin()
    const failed = await seedInvoice(invoices, 'FAILED')
    const scheduled = await seedInvoice(invoices, 'SCHEDULED')
    invoices.retry = async () => false
    invoices.expedite = async () => false

    const retry = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${failed.id}/retry`, {
        method: 'POST',
        headers: ADMIN,
      }),
    )
    const emitNow = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${scheduled.id}/emit-now`, {
        method: 'POST',
        headers: ADMIN,
      }),
    )

    expect(retry.status).toBe(409)
    expect(emitNow.status).toBe(409)
    expect(invoices.events.some((e) => e.type === 'RETRIED_BY_ADMIN')).toBe(false)
    expect(invoices.events.some((e) => e.type === 'EMIT_NOW_REQUESTED')).toBe(false)
  })

  test('substitute: cria SCHEDULED(now) vinculada; exige ≥1 campo e CPF válido', async () => {
    const { app, invoices, payments } = buildAdmin()
    const original = await seedInvoice(invoices, 'EMITTED')
    // A substituta re-verifica o pagamento (fail-fast): registra um PAID.
    payments.set(paidSnapshot({ id: original.paymentId }))

    const nothing = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${original.id}/substitute`, {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({}),
      }),
    )
    expect(nothing.status).toBe(400)

    const badCpf = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${original.id}/substitute`, {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ customerDocument: '123' }),
      }),
    )
    expect(badCpf.status).toBe(400)

    const ok = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${original.id}/substitute`, {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ customerName: 'Maria Corrigida' }),
      }),
    )
    expect(ok.status).toBe(201)
    const { id } = (await ok.json()) as { id: string }
    const substitute = await invoices.findById(id)
    expect(substitute?.status).toBe('SCHEDULED')
    expect(substitute?.substitutesId).toBe(original.id)
    expect(substitute?.customer.name).toBe('Maria Corrigida')
    expect(substitute?.customer.document).toBe('52998224725') // herdado

    // 2ª substituição com uma já EM VOO → 409 (sem criar DUAS NFS-e reais p/ a venda).
    const dup = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${original.id}/substitute`, {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ customerName: 'Outra Tentativa' }),
      }),
    )
    expect(dup.status).toBe(409)
    expect((await dup.json()) as Record<string, unknown>).toMatchObject({
      error: { code: 'SUBSTITUTE_IN_PROGRESS' },
    })
  })

  test('FAM72: explicit adjustToNetPaid can substitute only the amount without a fake customer correction', async () => {
    const { app, invoices, payments } = buildAdmin()
    const original = await seedInvoice(invoices, 'EMITTED')
    payments.set(paidSnapshot({ id: original.paymentId, partialRefundedInCents: 1200n }))
    const response = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${original.id}/substitute`, {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ adjustToNetPaid: true }),
      }),
    )
    expect(response.status).toBe(201)
    const value = (await response.json()) as { id: string }
    expect((await invoices.findById(value.id))?.amountInCents).toBe(2500n)
  })

  test('FAM72: explicit net adjustment without a lower qualified amount refuses before scheduling', async () => {
    for (const alreadyNet of [false, true]) {
      const { app, invoices, payments } = buildAdmin(),
        original = await seedInvoice(invoices, 'EMITTED')
      if (alreadyNet) original.amountInCents = 2500n
      payments.set(
        paidSnapshot({ id: original.paymentId, partialRefundedInCents: alreadyNet ? 1200n : 0n }),
      )
      const response = await app.handle(
        new Request(`http://localhost/fiscal/admin/invoices/${original.id}/substitute`, {
          method: 'POST',
          headers: { ...ADMIN, 'content-type': 'application/json' },
          body: JSON.stringify({ adjustToNetPaid: true }),
        }),
      )
      expect(response.status).toBe(409)
      expect(await invoices.findActiveSubstituteFor(original.id)).toBeNull()
    }
  })

  test('substitute de pagamento estornado → 409 (re-verifica o pagamento)', async () => {
    const { app, invoices, payments } = buildAdmin()
    const original = await seedInvoice(invoices, 'EMITTED')
    payments.set(paidSnapshot({ id: original.paymentId, refundedAt: new Date() }))

    const res = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${original.id}/substitute`, {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ customerName: 'X Corrigido' }),
      }),
    )
    expect(res.status).toBe(409)
  })

  test('substitute que perde a corrida de criação → 409 sem auditoria falsa', async () => {
    const { app, invoices, payments } = buildAdmin()
    const original = await seedInvoice(invoices, 'EMITTED')
    payments.set(paidSnapshot({ id: original.paymentId }))
    const getPayment = payments.getPayment.bind(payments)
    payments.getPayment = async (paymentId) => {
      await invoices.schedule({
        paymentId,
        customer: original.customer,
        amountInCents: original.amountInCents,
        serviceDescription: 'Correção concorrente',
        offerId: original.offerId,
        guaranteeDays: original.guaranteeDays,
        paidAt: original.paidAt,
        scheduledFor: new Date(),
        ambiente: original.ambiente,
        substitutesId: original.id,
      })
      return getPayment(paymentId)
    }

    const res = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${original.id}/substitute`, {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ customerName: 'Correção solicitada depois' }),
      }),
    )

    expect(res.status).toBe(409)
    expect(invoices.events.some((event) => event.type === 'SUBSTITUTION_CREATED')).toBe(false)
  })

  test('stats agrupa por status', async () => {
    const { app, invoices } = buildAdmin()
    await seedInvoice(invoices, 'EMITTED')
    await seedInvoice(invoices, 'FAILED')
    const res = await app.handle(
      new Request('http://localhost/fiscal/admin/stats', { headers: ADMIN }),
    )
    const body = (await res.json()) as { byStatus: Record<string, number> }
    expect(body.byStatus.EMITTED).toBe(1)
    expect(body.byStatus.FAILED).toBe(1)
  })
})

describe('Emissão manual', () => {
  const ADMIN = {
    'x-auth-user-role': 'admin',
    'x-auth-user-status': 'active',
    'x-auth-user-id': 'u-1',
    'x-internal-token': 'tok-interno-fiscal-16',
  }

  function buildManual() {
    const built = build()
    const app = createServer({
      logger: silentLogger,
      handleWebhook: null as never,
      processedWebhooks: new InMemoryProcessedWebhookStore(),
      invoices: built.invoices,
      payments: built.payments,
      catalog: built.catalog,
      ambiente: 'producao-restrita',
      serviceDescPrefix: 'Treinamento on-line',
      webhookToleranceSeconds: 300,
      webhookProcessingStaleMs: 60_000,
      requireAdminEnabled: true,
      internalToken: 'tok-interno-fiscal-16',
      readiness: async () => {},
    })
    return { ...built, app }
  }

  test('emit-now: SCHEDULED ganha scheduledFor=AGORA; outros estados → 409', async () => {
    const { app, invoices } = buildManual()
    const future = new Date(Date.now() + 30 * 24 * 3600_000)
    const invoice = await invoices.schedule({
      paymentId: crypto.randomUUID(),
      customer: { name: 'M', email: 'm@m.com', document: '52998224725' },
      amountInCents: 3700n,
      serviceDescription: 'Curso',
      offerId: null,
      guaranteeDays: 30,
      paidAt: new Date(),
      scheduledFor: future,
      ambiente: 'producao-restrita',
    })

    const ok = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${invoice.id}/emit-now`, {
        method: 'POST',
        headers: ADMIN,
      }),
    )
    expect(ok.status).toBe(200)
    const after = await invoices.findById(invoice.id)
    expect(after?.scheduledFor.getTime()).toBeLessThan(future.getTime())
    expect(after?.scheduledFor.getTime()).toBeLessThanOrEqual(Date.now())

    Object.assign(after!, { status: 'EMITTED' })
    const wrong = await app.handle(
      new Request(`http://localhost/fiscal/admin/invoices/${invoice.id}/emit-now`, {
        method: 'POST',
        headers: ADMIN,
      }),
    )
    expect(wrong.status).toBe(409)
  })

  test('manual por paymentId: agenda p/ AGORA com snapshot do payments + descrição do catalog', async () => {
    const { app, invoices, payments, catalog } = buildManual()
    const paymentId = crypto.randomUUID()
    payments.set(paidSnapshot({ id: paymentId }))
    catalog.set({
      id: 'offer-1',
      name: 'Oferta',
      productName: 'No Comando da IA',
      guaranteeDays: 30,
    })

    const res = await app.handle(
      new Request('http://localhost/fiscal/admin/invoices', {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ paymentId }),
      }),
    )
    expect(res.status).toBe(201)
    const { id } = (await res.json()) as { id: string }
    const invoice = await invoices.findById(id)
    expect(invoice?.status).toBe('SCHEDULED')
    expect(invoice?.serviceDescription).toBe('Treinamento on-line - No Comando da IA')
    // Manual = emite AGORA (não espera a garantia).
    expect(invoice?.scheduledFor.getTime()).toBeLessThanOrEqual(Date.now())
    expect(invoices.events.some((e) => e.type === 'SCHEDULED' && e.actor === 'admin:u-1')).toBe(
      true,
    )
  })

  test('manual: pagamento não-PAID → 409; inexistente → 404; nota ativa já existe → 409', async () => {
    const { app, invoices, payments } = buildManual()
    const refundedId = crypto.randomUUID()
    payments.set(paidSnapshot({ id: refundedId, status: 'REFUNDED' }))
    const notPaid = await app.handle(
      new Request('http://localhost/fiscal/admin/invoices', {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ paymentId: refundedId }),
      }),
    )
    expect(notPaid.status).toBe(409)

    const missing = await app.handle(
      new Request('http://localhost/fiscal/admin/invoices', {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ paymentId: crypto.randomUUID() }),
      }),
    )
    expect(missing.status).toBe(404)

    const dupId = crypto.randomUUID()
    payments.set(paidSnapshot({ id: dupId }))
    await invoices.schedule({
      paymentId: dupId,
      customer: { name: 'M', email: 'm@m.com', document: '52998224725' },
      amountInCents: 3700n,
      serviceDescription: 'Curso',
      offerId: null,
      guaranteeDays: null,
      paidAt: new Date(),
      scheduledFor: new Date(),
      ambiente: 'producao-restrita',
    })
    const dup = await app.handle(
      new Request('http://localhost/fiscal/admin/invoices', {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ paymentId: dupId }),
      }),
    )
    expect(dup.status).toBe(409)
    expect(((await dup.json()) as { error: { code: string } }).error.code).toBe(
      'INVOICE_ALREADY_EXISTS',
    )
  })

  test('manual que perde a corrida de criação → 409 sem auditoria falsa', async () => {
    const { app, invoices, payments, catalog } = buildManual()
    const paymentId = crypto.randomUUID()
    const snapshot = paidSnapshot({ id: paymentId })
    payments.set(snapshot)
    catalog.set({ id: 'offer-1', name: 'Oferta', productName: 'Produto', guaranteeDays: 7 })
    const getOfferById = catalog.getOfferById.bind(catalog)
    catalog.getOfferById = async (offerId) => {
      await invoices.schedule({
        paymentId,
        customer: {
          name: snapshot.customer!.name,
          email: snapshot.customer!.email,
          document: snapshot.customer!.document!,
        },
        amountInCents: snapshot.amountInCents,
        serviceDescription: 'Nota automática concorrente',
        offerId,
        guaranteeDays: 7,
        paidAt: snapshot.paidAt!,
        scheduledFor: new Date(Date.now() + 7 * 24 * 3600_000),
        ambiente: 'producao-restrita',
      })
      return getOfferById(offerId)
    }

    const res = await app.handle(
      new Request('http://localhost/fiscal/admin/invoices', {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ paymentId }),
      }),
    )

    expect(res.status).toBe(409)
    expect(invoices.events.some((event) => event.type === 'SCHEDULED')).toBe(false)
  })

  test('manual: substituta EMITTED também bloqueia nova nota para o mesmo pagamento', async () => {
    const { app, invoices, payments } = buildManual()
    const paymentId = crypto.randomUUID()
    payments.set(paidSnapshot({ id: paymentId }))
    const original = await invoices.schedule({
      paymentId,
      customer: { name: 'M', email: 'm@m.com', document: '52998224725' },
      amountInCents: 3700n,
      serviceDescription: 'Curso',
      offerId: null,
      guaranteeDays: null,
      paidAt: new Date(),
      scheduledFor: new Date(),
      ambiente: 'producao-restrita',
    })
    Object.assign(original, { status: 'SUBSTITUTED' })
    const substitute = await invoices.schedule({
      paymentId,
      customer: original.customer,
      amountInCents: original.amountInCents,
      serviceDescription: original.serviceDescription,
      offerId: original.offerId,
      guaranteeDays: original.guaranteeDays,
      paidAt: original.paidAt,
      scheduledFor: new Date(),
      ambiente: original.ambiente,
      substitutesId: original.id,
    })
    Object.assign(substitute, { status: 'EMITTED', accessKey: '1'.repeat(50) })

    const res = await app.handle(
      new Request('http://localhost/fiscal/admin/invoices', {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ paymentId }),
      }),
    )

    expect(res.status).toBe(409)
    expect(invoices.invoices.size).toBe(2)
  })

  test('manual: payments fora do ar → 502; CPF inválido no pagamento → 422', async () => {
    const { app, payments } = buildManual()
    payments.failWith = new Error('down')
    const down = await app.handle(
      new Request('http://localhost/fiscal/admin/invoices', {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ paymentId: crypto.randomUUID() }),
      }),
    )
    expect(down.status).toBe(502)

    payments.failWith = null
    const badCpfId = crypto.randomUUID()
    payments.set(
      paidSnapshot({ id: badCpfId, customer: { name: 'X', email: 'x@x.com', document: 'abc' } }),
    )
    const badCpf = await app.handle(
      new Request('http://localhost/fiscal/admin/invoices', {
        method: 'POST',
        headers: { ...ADMIN, 'content-type': 'application/json' },
        body: JSON.stringify({ paymentId: badCpfId }),
      }),
    )
    expect(badCpf.status).toBe(422)
  })
})

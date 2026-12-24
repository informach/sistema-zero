/**
 * Decisão 5 (24/12/2026): o estorno que chega do Payments no webhook do funil. O total revoga só
 * o que o pagamento concedeu (aqui, o fluxo antigo do lead; o pedido familiar tem bateria no
 * PostgreSQL real) e a marca segura a confirmação atrasada; a devolução parcial fica para a
 * equipe conferir.
 */
import { describe, expect, test } from 'bun:test'
import { makeFulfill } from '../../src/server/fulfillment'
import { makeGrantMembers, makeRevokeLeadRefund } from '../../src/server/members-grant'
import type { PaymentRefundStore } from '../../src/server/payment-refunds'
import { handlePaymentWebhook } from '../../src/server/webhook'
import { createFakeRepo } from '../fakes/fake-db'
import { createFakeGateway } from '../fakes/fake-gateway'

const TOKEN = 'token-interno-do-gateway'
const OFFER = 'curso-qa'

type Row = Parameters<PaymentRefundStore['finish']>[1] & {
  id: string
  paymentId: string
  kind: 'full' | 'partial'
}

function memoryRefunds() {
  const rows = new Map<string, Row>()
  const store: PaymentRefundStore = {
    async begin(input) {
      if (!rows.has(input.id))
        rows.set(input.id, {
          ...input,
          flow: 'unknown',
          state: 'review',
          reason: 'pendente',
          details: null,
        })
    },
    async finish(id, outcome) {
      const row = rows.get(id)
      if (row) rows.set(id, { ...row, ...outcome })
    },
    async isRefunded(paymentId) {
      return [...rows.values()].some((row) => row.paymentId === paymentId && row.kind === 'full')
    },
  }
  return { store, rows }
}

function req(body: Record<string, unknown>, deliveryId: string): Request {
  return new Request('http://localhost/api/webhooks/payments', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-internal-token': TOKEN,
      'x-delivery-id': deliveryId,
    },
    body: JSON.stringify({ id: deliveryId, ...body }),
  })
}

function setup() {
  const fake = createFakeRepo()
  const gw = createFakeGateway()
  const refunds = memoryRefunds()
  const deps = {
    repo: fake.repo,
    internalToken: TOKEN,
    fulfill: makeFulfill({ repo: fake.repo, gateway: gw.gateway }),
    grantMembers: makeGrantMembers({
      gateway: gw.gateway,
      resolveOffer: () => ({ offerSlug: OFFER }),
      repo: fake.repo,
    }),
    refunds: { store: refunds.store, revokeLead: makeRevokeLeadRefund(gw.gateway) },
  }
  return { ...fake, gw, refunds, deps }
}

async function paidLead(ctx: ReturnType<typeof setup>, paymentId: string) {
  const { id } = await ctx.repo.createLead()
  await ctx.repo.updateLead(id, {
    nome: 'Ana Souza',
    email: 'ana@example.com',
    telefone: '11999998888',
  })
  await ctx.repo.setPayment(id, paymentId)
  return id
}

describe('estorno no webhook do funil (decisão 5)', () => {
  test('estorno total sem paymentId é recusado e nada é gravado', async () => {
    const ctx = setup()
    const res = await handlePaymentWebhook(
      req({ event: 'payment.refunded', data: {} }, 'r-0'),
      ctx.deps,
    )
    expect(res.status).toBe(400)
    expect(ctx.refunds.rows.size).toBe(0)
    expect(ctx.gw.calls.refund).toHaveLength(0)
  })

  test('Members fora do ar: 502 (reentrega) e a entrega não é marcada', async () => {
    const ctx = setup()
    await paidLead(ctx, 'pay-1')
    ctx.gw.setRefundResult(503)
    const res = await handlePaymentWebhook(
      req({ event: 'payment.refunded', data: { paymentId: 'pay-1', subscriptionId: null } }, 'r-1'),
      ctx.deps,
    )
    expect(res.status).toBe(502)
    expect(await ctx.repo.isWebhookProcessed('r-1')).toBe(false)
    // A marca fica: a confirmação atrasada do mesmo pagamento já não concede.
    expect(await ctx.refunds.store.isRefunded('pay-1')).toBe(true)
  })

  test('resposta do Members fora do contrato também é reentregue', async () => {
    const ctx = setup()
    await paidLead(ctx, 'pay-1')
    ctx.gw.setRefundResult(200, { ok: true, outcome: 'apagou-tudo' })
    const res = await handlePaymentWebhook(
      req({ event: 'payment.refunded', data: { paymentId: 'pay-1' } }, 'r-1'),
      ctx.deps,
    )
    expect(res.status).toBe(502)
  })

  test('lead: o Members revoga pelo pagamento, com a assinatura e o período do ciclo estornado', async () => {
    const ctx = setup()
    const leadId = await paidLead(ctx, 'pay-c2')
    await ctx.repo.setSubscription(leadId, 'sub-1', 1)
    const period = { startsAt: '2026-10-15T00:00:00.000Z', endsAt: '2026-11-15T00:00:00.000Z' }
    const res = await handlePaymentWebhook(
      req(
        {
          event: 'payment.refunded',
          data: {
            paymentId: 'pay-c2',
            subscriptionId: 'sub-1',
            refundedAt: '2026-10-20T00:00:00.000Z',
            cycleAccess: { version: 1, kind: 'VERIFIED_PERIOD', period },
          },
        },
        'r-2',
      ),
      ctx.deps,
    )
    expect(res.status).toBe(200)
    expect(ctx.gw.calls.refund.map((call) => call.input)).toEqual([
      { paymentId: 'pay-c2', subscriptionId: 'sub-1', period },
    ])
    expect(ctx.refunds.rows.get('pay-c2')).toMatchObject({ flow: 'lead', state: 'applied' })
    expect(await ctx.repo.isWebhookProcessed('r-2')).toBe(true)
  })

  test('lead: o que o Members não consegue revogar só por este pagamento fica para conferência', async () => {
    const ctx = setup()
    await paidLead(ctx, 'pay-1')
    ctx.gw.setRefundResult(200, { ok: true, outcome: 'review', reason: 'Há ciclo pago depois.' })
    await handlePaymentWebhook(
      req({ event: 'payment.refunded', data: { paymentId: 'pay-1' } }, 'r-3'),
      ctx.deps,
    )
    expect(ctx.refunds.rows.get('pay-1')).toMatchObject({
      flow: 'lead',
      state: 'review',
      reason: 'Há ciclo pago depois.',
    })
  })

  test('estorno antes da confirmação: o payment.paid atrasado não registra nem concede', async () => {
    const ctx = setup()
    const leadId = await paidLead(ctx, 'pay-late')
    expect(
      (
        await handlePaymentWebhook(
          req({ event: 'payment.refunded', data: { paymentId: 'pay-late' } }, 'r-4'),
          ctx.deps,
        )
      ).status,
    ).toBe(200)
    const paid = await handlePaymentWebhook(
      req({ event: 'payment.paid', data: { paymentId: 'pay-late' } }, 'p-4'),
      ctx.deps,
    )
    expect(paid.status).toBe(200)
    expect(await paid.json()).toMatchObject({ ok: true, refunded: true })
    expect(ctx.leads.get(leadId)?.paidAt).toBeNull()
    expect(ctx.gw.calls.ensureBuyer).toHaveLength(0)
    expect(ctx.gw.calls.grant).toHaveLength(0)
  })

  test('pagamento que o funil não conhece: registrado como não encontrado, sem chamar o Members', async () => {
    const ctx = setup()
    const res = await handlePaymentWebhook(
      req({ event: 'payment.refunded', data: { paymentId: 'pay-x' } }, 'r-5'),
      ctx.deps,
    )
    expect(res.status).toBe(200)
    expect(ctx.refunds.rows.get('pay-x')).toMatchObject({ state: 'not_found' })
    expect(ctx.gw.calls.refund).toHaveLength(0)
  })

  test('devolução parcial: não revoga; fica para conferência, uma linha por devolução', async () => {
    const ctx = setup()
    await paidLead(ctx, 'pay-1')
    for (const [partialRefundId, delivery] of [
      ['dev-1', 'pr-1'],
      ['dev-2', 'pr-2'],
      ['dev-1', 'pr-3'],
    ] as const) {
      const res = await handlePaymentWebhook(
        req(
          {
            event: 'payment.partially_refunded',
            data: {
              paymentId: 'pay-1',
              partialRefundId,
              amountInCents: '1000',
              settledRefundedInCents: '1000',
              paidAmountInCents: '9700',
            },
          },
          delivery,
        ),
        ctx.deps,
      )
      expect(res.status).toBe(200)
    }
    expect([...ctx.refunds.rows.keys()].sort()).toEqual([
      'pay-1:partial:dev-1',
      'pay-1:partial:dev-2',
    ])
    expect(ctx.refunds.rows.get('pay-1:partial:dev-1')).toMatchObject({
      kind: 'partial',
      state: 'review',
    })
    expect(await ctx.refunds.store.isRefunded('pay-1')).toBe(false)
    expect(ctx.gw.calls.refund).toHaveLength(0)
  })

  test('devolução parcial sem o id da devolução é recusada', async () => {
    const ctx = setup()
    const res = await handlePaymentWebhook(
      req({ event: 'payment.partially_refunded', data: { paymentId: 'pay-1' } }, 'pr-x'),
      ctx.deps,
    )
    expect(res.status).toBe(400)
    expect(ctx.refunds.rows.size).toBe(0)
  })
})

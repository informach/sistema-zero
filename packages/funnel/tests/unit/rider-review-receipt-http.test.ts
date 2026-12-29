import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import { createGatewayClient } from '../../src/lib/gateway-client'
import { OrderDependencyUnavailableError } from '../../src/server/family-order/ports'
import {
  gatewayRiderReviewReceipts,
  readRiderReviewReceipt,
} from '../../src/server/family-order/rider-review-receipt.gateway'
import { syntheticRiderReviewAuthority } from '../fixtures/rider-review-authority'

const secret = 'synthetic-fam66-receipt-hmac',
  sub = randomUUID(),
  ref = {
    orderId: randomUUID(),
    componentId: randomUUID(),
    key: 'original-command',
    note: 'Conferido pela equipe.',
  },
  command = { key: ref.key, amountCents: 34690, itemName: 'Assinatura familiar + 1 criança extra' }
const cap = () => syntheticRiderReviewAuthority('rider-review-end', ref)
const reject = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e) => e,
  )
test('TCP+HMAC reais na consulta readonly: corpo/rota assinados, echo e prazo estritos', async () => {
  let calls = 0
  const server = Bun.serve({
    port: 0,
    async fetch(request) {
      calls++
      const raw = await request.text(),
        pathname = new URL(request.url).pathname
      expect(pathname).toBe(`/payments/subscriptions/${sub}/recurring-amount/receipt`)
      expect(JSON.parse(raw)).toEqual(command)
      expect(request.headers.get('authorization')).toBeNull()
      expect(request.headers.get('x-consumer-id')).toBe('funnel')
      expect(
        verifyHmacSignature({
          secret,
          body: canonicalHmacMessage({ method: 'POST', path: pathname, body: raw }),
          signatureHeader: request.headers.get('x-signature') ?? undefined,
          nowSeconds: Math.floor(Date.now() / 1000),
          toleranceSeconds: 10,
        }).valid,
      ).toBe(true)
      const at = new Date()
      return Response.json({
        request: { subscriptionId: sub, command },
        checkedAt: at.toISOString(),
        validUntil: new Date(+at + 500).toISOString(),
        result: { state: 'missing' },
      })
    },
  })
  try {
    const source = gatewayRiderReviewReceipts(
      createGatewayClient({ baseUrl: server.url.origin, consumerId: 'funnel', hmacSecret: secret }),
    )
    const current = await cap()
    expect((await readRiderReviewReceipt(source, sub, command, current)).result).toEqual({
      state: 'missing',
    })
    expect(current.remainingMs()).toBeLessThanOrEqual(500)
    expect(calls).toBe(1)
  } finally {
    server.stop(true)
  }
})
test('redirect não repassa token/corpo; HTTP indisponível não vira missing', async () => {
  let leaked = 0
  const destination = Bun.serve({
    port: 0,
    fetch() {
      leaked++
      return Response.json({})
    },
  })
  const redirect = Bun.serve({
    port: 0,
    fetch: () => new Response(null, { status: 307, headers: { location: destination.url.href } }),
  })
  try {
    const source = gatewayRiderReviewReceipts(
      createGatewayClient({
        baseUrl: redirect.url.origin,
        consumerId: 'funnel',
        hmacSecret: secret,
      }),
    )
    expect(await reject(readRiderReviewReceipt(source, sub, command, await cap()))).toBeInstanceOf(
      OrderDependencyUnavailableError,
    )
    expect(leaked).toBe(0)
  } finally {
    redirect.stop(true)
    destination.stop(true)
  }
})
test('eco divergente ou janela encerrada são indisponibilidade, não prova financeira', async () => {
  for (const mode of ['mismatch', 'expired'] as const) {
    const now = new Date()
    const source = {
      async read() {
        return {
          request: { subscriptionId: mode === 'mismatch' ? randomUUID() : sub, command },
          checkedAt: new Date(+now - 1000).toISOString(),
          validUntil: new Date(+now + (mode === 'expired' ? -1 : 1000)).toISOString(),
          result: { state: 'missing' },
        }
      },
    }
    expect(await reject(readRiderReviewReceipt(source, sub, command, await cap()))).toBeInstanceOf(
      Error,
    )
  }
})

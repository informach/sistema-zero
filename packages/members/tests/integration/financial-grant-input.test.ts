import { expect, spyOn, test } from 'bun:test'
import {
  FINANCIAL_PURCHASE_DELIVERY_MAX_BYTES,
  FINANCIAL_PURCHASE_GRANT_MAX_BYTES,
  PAYMENTS_SOURCE_CONSUMER_HEADER,
} from '@sistemazero/core/commerce'
import { financialPurchaseGrantFixture } from '../fixtures/financial-purchase-grant'
import { buildApp, signedWebhookHeaders } from '../helpers'

const path = '/members/webhooks/grant',
  token = 'controlled-members-existing-token'

function setup(internalToken: string | undefined = token) {
  const rig = buildApp({ internalToken }),
    grant = financialPurchaseGrantFixture(),
    deliveryId = `grant:${grant.paymentId}:${grant.financialPurchase.reference.eventId}`,
    catalog = spyOn(rig.catalog, 'resolveOfferEntitlements'),
    dedupe = spyOn(rig.processed, 'isProcessed'),
    mark = spyOn(rig.processed, 'markProcessed')
  function call(body: unknown = grant, headers: Record<string, string> = {}, id = deliveryId) {
    const raw = typeof body === 'string' ? body : JSON.stringify(body)
    return rig.app.handle(
      new Request(`http://members.test.invalid${path}`, {
        method: 'POST',
        body: raw,
        headers: {
          ...signedWebhookHeaders(path, raw, id),
          'x-internal-token': token,
          'x-consumer-id': 'actual-money-owner',
          [PAYMENTS_SOURCE_CONSUMER_HEADER]: 'actual-money-owner',
          ...headers,
        },
      }),
    )
  }
  function noLegacyEffects() {
    expect(catalog).not.toHaveBeenCalled()
    expect(dedupe).not.toHaveBeenCalled()
    expect(mark).not.toHaveBeenCalled()
    expect(rig.hubCalls).toHaveLength(0)
  }
  return { ...rig, grant, deliveryId, call, noLegacyEffects, dedupe }
}

test('financial delivery is preserved and cannot use catalog, legacy dedupe or an incomplete receiver', async () => {
  const rig = setup()
  const response = await rig.call()
  expect(response.status).toBe(503)
  expect((await response.json()).error.code).toBe('FINANCIAL_SOURCE_UNAVAILABLE')
  rig.noLegacyEffects()
  // A previous generic delivery id cannot acknowledge this source revision.
  await rig.processed.markProcessed(rig.deliveryId)
  rig.dedupe.mockClear()
  expect((await rig.call()).status).toBe(503)
  expect(rig.dedupe).not.toHaveBeenCalled()
})

test('null, future receipts and extra raw fields cannot be stripped into a successful old grant', async () => {
  const rig = setup()
  for (const body of [
    { ...rig.grant, financialPurchase: null },
    { ...rig.grant, financialPurchase: { ...rig.grant.financialPurchase, version: 2 } },
    { ...rig.grant, expectedConsumerId: 'forged-body-owner' },
    { ...rig.grant, purchaseTermsVersion: 'mutable-terms' },
    { ...rig.grant, accessPolicy: { ...rig.grant.accessPolicy, hidden: true } },
  ])
    expect((await rig.call(body)).status).toBe(422)
  rig.noLegacyEffects()
})

test('signature, token, signer identity, consumer context and delivery identity are checked first', async () => {
  const rig = setup()
  expect((await rig.call(rig.grant, { 'x-signature': 'invalid' })).status).toBe(401)
  expect((await rig.call(rig.grant, { 'x-internal-token': 'forged' })).status).toBe(401)
  expect((await rig.call(rig.grant, { [PAYMENTS_SOURCE_CONSUMER_HEADER]: '' })).status).toBe(401)
  expect((await rig.call(rig.grant, { 'x-consumer-id': 'different-signer' })).status).toBe(401)
  expect(
    (
      await rig.call(rig.grant, {
        'x-consumer-id': 'another-owner',
        [PAYMENTS_SOURCE_CONSUMER_HEADER]: 'another-owner',
      })
    ).status,
  ).toBe(403)
  expect((await rig.call(rig.grant, {}, 'other-delivery')).status).toBe(422)
  rig.noLegacyEffects()
})

test('missing configured credential is unavailable, with no legacy fallback or marker', async () => {
  const rig = setup('')
  expect((await rig.call()).status).toBe(503)
  rig.noLegacyEffects()
})

test('the real parser counts raw UTF-8 bytes, accepts a large valid receipt and refuses raw padding', async () => {
  const rig = setup()
  rig.grant.financialPurchase.commercial.couponCode = '🧡'.repeat(17_000)
  const raw = JSON.stringify(rig.grant)
  expect(new TextEncoder().encode(raw).byteLength).toBeGreaterThan(64 * 1024)
  expect((await rig.call(raw)).status).toBe(503)
  const padding = FINANCIAL_PURCHASE_GRANT_MAX_BYTES - new TextEncoder().encode(raw).byteLength
  expect((await rig.call(`${' '.repeat(padding)}${raw}`)).status).toBe(503)
  expect((await rig.call(`${' '.repeat(FINANCIAL_PURCHASE_GRANT_MAX_BYTES)}${raw}`)).status).toBe(
    413,
  )
  expect((await rig.call('é'.repeat(FINANCIAL_PURCHASE_GRANT_MAX_BYTES / 2 + 1))).status).toBe(413)
  rig.grant.financialPurchase.commercial.couponCode = '🧡'.repeat(
    FINANCIAL_PURCHASE_DELIVERY_MAX_BYTES / 4,
  )
  expect((await rig.call()).status).toBe(422)
  rig.noLegacyEffects()
})

test('an unknown-length overflowing stream is stopped before signature or delivery handling', async () => {
  const rig = setup()
  let canceled = false,
    pulls = 0
  const response = await rig.app.handle(
    new Request(`http://members.test.invalid${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-signature': 'invalid' },
      body: new ReadableStream<Uint8Array>({
        pull(controller) {
          pulls++
          controller.enqueue(new Uint8Array(16 * 1024))
        },
        cancel() {
          canceled = true
        },
      }),
    }),
  )
  expect(response.status).toBe(413)
  expect(canceled).toBe(true)
  expect(pulls).toBeLessThanOrEqual(12)
  rig.noLegacyEffects()
})

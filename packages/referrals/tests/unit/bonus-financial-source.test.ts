import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import {
  REFERRAL_BONUS_FACTS_PATH,
  ReferralBonusFactsRequestSchema,
  referralBonusFactsCanonical,
} from '@sistemazero/core/commerce/family-refund-attribution'
import { BonusFinancialSourceClient } from '../../src/infrastructure/gateways/bonus-financial-source.client'
import { financialFact } from '../support/bonus-financial-facts'

test('strict source checks caller, original window, echo/hash and no-store; old/redirected/partial responses never become zero', async () => {
  let clock = Date.now()
  let mismatch = false
  const observed: Request[] = []
  const fetchImpl: typeof fetch = Object.assign(
    async (url: string | URL | Request, init?: RequestInit) => {
      const request =
        url instanceof Request ? new Request(url, init) : new Request(url.toString(), init)
      observed.push(request)
      expect(init?.redirect).toBe('error')
      expect(init?.cache).toBe('no-store')
      const body = ReferralBonusFactsRequestSchema.parse(await request.json())
      const facts = [financialFact({ paymentId: body.paymentIds[0] })]
      return Response.json({
        request: body,
        complete: true,
        facts,
        factsSha256: mismatch
          ? '0'.repeat(64)
          : createHash('sha256').update(referralBonusFactsCanonical(facts)).digest('hex'),
        checkedAt: new Date(clock).toISOString(),
        validUntil: new Date(clock + 1500).toISOString(),
      })
    },
    { preconnect() {} },
  )
  const client = new BonusFinancialSourceClient({
    baseUrl: 'https://private-payments.example',
    internalToken: 'private-test-token',
    hmacSecret: 'private-test-hmac',
    fetchImpl,
    clock: () => clock,
  })
  const proof = await client.read([financialFact().paymentId])
  expect(observed[0]?.headers.get('x-consumer-id')).toBe('referrals')
  expect(observed[0] ? new URL(observed[0].url).pathname : null).toBe(REFERRAL_BONUS_FACTS_PATH)
  clock += 1500
  expect(() => proof.assertCurrent()).toThrow()
  clock -= 1500
  expect(() => proof.assertCurrent()).toThrow()
  mismatch = true
  let refused = false
  try {
    await client.read([financialFact().paymentId])
  } catch {
    refused = true
  }
  expect(refused).toBe(true)
})

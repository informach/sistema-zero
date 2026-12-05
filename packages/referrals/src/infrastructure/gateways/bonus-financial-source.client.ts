import { createHash } from 'node:crypto'
import {
  REFERRAL_BONUS_FACTS_PATH,
  ReferralBonusFactsRequestSchema,
  ReferralBonusFactsResponseSchema,
  referralBonusFactsCanonical,
} from '@sistemazero/core/commerce/family-refund-attribution'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { BonusUnavailableError } from '../../domain/bonus-reconciliation'
import type {
  BonusFinancialEvidence,
  BonusFinancialSource,
} from '../../domain/ports/bonus-reconciliation.port'

export class BonusFinancialSourceClient implements BonusFinancialSource {
  constructor(
    private readonly opts: {
      baseUrl: string
      internalToken?: string
      hmacSecret?: string
      fetchImpl?: typeof fetch
      clock?: () => number
    },
  ) {}
  async read(paymentIds: readonly string[]): Promise<BonusFinancialEvidence> {
    const clock = this.opts.clock ?? Date.now
    const start = clock()
    const monotonicStart = performance.now()
    let previous = start
    let closed = false
    let deadline = start + 2000
    const assertCurrent = () => {
      const now = clock()
      if (
        closed ||
        now < previous ||
        now >= deadline ||
        performance.now() - monotonicStart >= deadline - start
      ) {
        closed = true
        throw new BonusUnavailableError()
      }
      previous = now
      return now
    }
    try {
      if (!this.opts.internalToken || !this.opts.hmacSecret) throw new BonusUnavailableError()
      const request = ReferralBonusFactsRequestSchema.parse({
        purpose: 'referral_bonus_adjustment_facts_v1',
        operationId: crypto.randomUUID(),
        paymentIds: [...paymentIds],
      })
      const body = JSON.stringify(request)
      const ts = Math.floor(start / 1000)
      const signature = signHmac(
        this.opts.hmacSecret,
        canonicalHmacMessage({ method: 'POST', path: REFERRAL_BONUS_FACTS_PATH, body }),
        ts,
      )
      const response = await (this.opts.fetchImpl ?? fetch)(
        `${this.opts.baseUrl.replace(/\/$/, '')}${REFERRAL_BONUS_FACTS_PATH}`,
        {
          method: 'POST',
          body,
          redirect: 'error',
          cache: 'no-store',
          signal: AbortSignal.timeout(2000),
          headers: {
            'content-type': 'application/json',
            'x-consumer-id': 'referrals',
            'x-signature': `t=${ts},v1=${signature}`,
            'x-internal-token': this.opts.internalToken,
          },
        },
      )
      assertCurrent()
      if (!response.ok || Number(response.headers.get('content-length') ?? '0') > 1024 * 1024)
        throw new BonusUnavailableError()
      const reader = response.body?.getReader()
      if (!reader) throw new BonusUnavailableError()
      const chunks: Uint8Array[] = []
      let length = 0
      try {
        while (true) {
          const chunk = await reader.read()
          assertCurrent()
          if (chunk.done) break
          length += chunk.value.byteLength
          if (length > 1024 * 1024) throw new BonusUnavailableError()
          chunks.push(chunk.value)
        }
      } finally {
        await reader.cancel().catch(() => {})
      }
      const bytes = new Uint8Array(length)
      let offset = 0
      for (const chunk of chunks) {
        bytes.set(chunk, offset)
        offset += chunk.byteLength
      }
      const answer = ReferralBonusFactsResponseSchema.parse(
        JSON.parse(new TextDecoder().decode(bytes)),
      )
      const observed = assertCurrent()
      if (
        JSON.stringify(answer.request) !== JSON.stringify(request) ||
        Date.parse(answer.checkedAt) > observed ||
        answer.factsSha256 !==
          createHash('sha256').update(referralBonusFactsCanonical(answer.facts)).digest('hex')
      )
        throw new BonusUnavailableError()
      deadline = Math.min(deadline, Date.parse(answer.validUntil))
      assertCurrent()
      return {
        facts: structuredClone(answer.facts),
        checkedAt: answer.checkedAt,
        get validUntil() {
          return new Date(deadline).toISOString()
        },
        assertCurrent,
      }
    } catch {
      closed = true
      throw new BonusUnavailableError()
    }
  }
}

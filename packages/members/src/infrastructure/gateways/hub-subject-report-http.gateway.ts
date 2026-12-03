import { canonicalJson } from '@sistemazero/core/creations'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  HubSubjectReportRequestSchema,
  HubSubjectReportResponseSchema,
} from '@sistemazero/core/hub-subject-report'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { HubSubjectReportGateway } from '../../domain/ports/hub-subject-report.port'

/** Private purpose transport. HMAC authenticates Members, not permission to read the target. */
export function createHubSubjectReportHttpGateway(options: {
  baseUrl?: string
  hmacSecret: string
  clock: () => Date
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): HubSubjectReportGateway {
  return {
    async read(input, originalAssertCurrent) {
      const request = HubSubjectReportRequestSchema.parse(input),
        start = options.clock().getTime()
      let last = start,
        deadline = Date.parse(request.window.validUntil),
        closed = false
      const assertCurrent = () => {
        const at = options.clock().getTime()
        if (closed || !Number.isFinite(at) || at < last || at >= deadline) {
          closed = true
          throw new LearningIdentityUnavailableError()
        }
        try {
          originalAssertCurrent()
        } catch {
          closed = true
          throw new LearningIdentityUnavailableError()
        }
        last = at
        return at
      }
      try {
        assertCurrent()
        if (!options.baseUrl?.trim() || !options.hmacSecret.trim())
          throw new LearningIdentityUnavailableError()
        const url = new URL('/hub/internal/subject-report', options.baseUrl),
          rawBody = JSON.stringify(request)
        const timestamp = Math.floor(assertCurrent() / 1000)
        const signature = signHmac(
          options.hmacSecret,
          canonicalHmacMessage({ method: 'POST', path: url.pathname, body: rawBody }),
          timestamp,
        )
        const response = await (options.fetchImpl ?? fetch)(url, {
          method: 'POST',
          cache: 'no-store',
          redirect: 'error',
          headers: {
            'content-type': 'application/json',
            'x-signature': `t=${timestamp},v1=${signature}`,
          },
          body: rawBody,
          signal: AbortSignal.timeout(Math.max(1, Math.floor(deadline - assertCurrent()))),
        })
        assertCurrent()
        if (response.status === 403 || response.status === 404)
          throw new ForbiddenError('Esta sessão não autoriza a consulta do sujeito.')
        if (response.status !== 200) throw new LearningIdentityUnavailableError()
        const receipt = HubSubjectReportResponseSchema.parse(await response.json())
        if (
          canonicalJson(receipt.request) !== canonicalJson(request) ||
          Date.parse(receipt.checkedAt) > assertCurrent()
        )
          throw new LearningIdentityUnavailableError()
        deadline = Math.min(deadline, Date.parse(receipt.validUntil))
        assertCurrent()
        return Object.freeze({ response: receipt, assertCurrent })
      } catch (error) {
        closed = true
        if (error instanceof ForbiddenError) throw error
        throw new LearningIdentityUnavailableError()
      }
    },
  }
}

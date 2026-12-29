import { awaitWithSignal } from '@sistemazero/core/http'
import {
  PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH,
  ParentReportAcceptanceAuthorityRequestSchema,
  ParentReportAcceptanceAuthoritySchema,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { staffCanonical } from '@sistemazero/core/staff'
import { ParentReportAcceptanceUnavailableError } from '../../domain/parent-report/errors'
import type { Clock } from '../../domain/ports/clock.port'
import type { ParentReportAcceptanceAuthorityPort } from '../../domain/ports/parent-report-authority.port'

/** Gateway authenticates messaging and injects the Members token and producer principal. */
export function createParentReportAcceptanceAuthorityGateway(options: {
  gatewayUrl: string
  hmacSecret: string
  clock: Clock
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): ParentReportAcceptanceAuthorityPort {
  return {
    async authorize(input) {
      try {
        const request = ParentReportAcceptanceAuthorityRequestSchema.parse(input),
          checkedAt = Date.parse(request.window.checkedAt),
          deadline = Date.parse(request.window.validUntil),
          expected = staffCanonical(request)
        let last = checkedAt,
          closed = false
        const current = () => {
          const now = options.clock.now().getTime()
          if (closed || !Number.isFinite(now) || now < last || now >= deadline) {
            closed = true
            throw new ParentReportAcceptanceUnavailableError()
          }
          last = now
          return now
        }
        const started = current(),
          url = new URL(PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH, options.gatewayUrl),
          token = options.hmacSecret.trim()
        if (!token || !['https:', 'http:'].includes(url.protocol))
          throw new ParentReportAcceptanceUnavailableError()
        const body = JSON.stringify(request),
          timestamp = Math.floor(started / 1000),
          signature = signHmac(
            token,
            canonicalHmacMessage({ method: 'POST', path: url.pathname, body }),
            timestamp,
          ),
          signal = AbortSignal.timeout(Math.max(1, deadline - current()))
        const response = await awaitWithSignal(
          () =>
            (options.fetchImpl ?? fetch)(url, {
              method: 'POST',
              cache: 'no-store',
              redirect: 'error',
              signal,
              headers: {
                'content-type': 'application/json',
                'x-consumer-id': 'messaging',
                'x-signature': `t=${timestamp},v1=${signature}`,
              },
              body,
            }),
          signal,
        )
        current()
        if (response.status !== 200) throw new ParentReportAcceptanceUnavailableError()
        const data: unknown = await awaitWithSignal(() => response.json(), signal),
          frame = ParentReportAcceptanceAuthoritySchema.parse(data)
        if (staffCanonical(frame.request) !== expected || Date.parse(frame.validUntil) <= current())
          throw new ParentReportAcceptanceUnavailableError()
        return frame
      } catch {
        throw new ParentReportAcceptanceUnavailableError()
      }
    },
  }
}

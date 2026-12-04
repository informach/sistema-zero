import {
  FAMILY_PAUSE_BODY_LIMIT,
  FAMILY_PAUSE_FUNDING_PATH,
  FamilyPauseFundingRequestSchema,
  FamilyPauseFundingResponseSchema,
} from '@sistemazero/core/family-commerce/pause-return'
import { readJsonBodyWithLimit } from '@sistemazero/core/http'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import type { PauseFundingSource } from './paid-base-presence'
import { FamilyPauseReturnUnavailableError } from './pause-return-window'

/** Consulta factual S2S, com orçamento do request original; nunca usa o DTO admin/fiscal. */
export function createPauseFundingSource(options: {
  gatewayUrl: string
  hmacSecret: string
  fetchImpl?: typeof fetch
}): PauseFundingSource {
  const url = new URL(options.gatewayUrl)
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash ||
    options.hmacSecret.length < 16
  )
    throw new FamilyPauseReturnUnavailableError()
  const doFetch = options.fetchImpl ?? fetch
  return {
    async read(raw, window) {
      try {
        window.assertCurrent()
        const request = FamilyPauseFundingRequestSchema.parse(raw),
          body = JSON.stringify(request)
        const timestamp = Math.floor(Date.now() / 1000)
        const signal = AbortSignal.timeout(window.remainingMs())
        const response = await doFetch(`${url.origin}${FAMILY_PAUSE_FUNDING_PATH}`, {
          method: 'POST',
          body,
          signal,
          redirect: 'error',
          cache: 'no-store',
          headers: {
            'content-type': 'application/json',
            'x-consumer-id': 'funnel',
            'x-signature': `t=${timestamp},v1=${signHmac(options.hmacSecret, canonicalHmacMessage({ method: 'POST', path: FAMILY_PAUSE_FUNDING_PATH, body }), timestamp)}`,
          },
        })
        if (response.status !== 200) {
          await response.body?.cancel()
          throw new FamilyPauseReturnUnavailableError()
        }
        window.assertCurrent()
        const answer = FamilyPauseFundingResponseSchema.parse(
          await readJsonBodyWithLimit(response, FAMILY_PAUSE_BODY_LIMIT, signal),
        )
        if (JSON.stringify(answer.request) !== JSON.stringify(request))
          throw new FamilyPauseReturnUnavailableError()
        window.narrow(answer.checkedAt, answer.validUntil)
        return answer
      } catch {
        throw new FamilyPauseReturnUnavailableError()
      }
    },
  }
}

import {
  FAMILY_PAUSE_BODY_LIMIT,
  FAMILY_PAUSE_RETURN_PATH,
  FAMILY_PAUSE_WINDOW_MS,
  FamilyPauseReturnRequestSchema,
  FamilyPauseReturnResponseSchema,
} from '@sistemazero/core/family-commerce/pause-return'
import { readJsonBodyWithLimit } from '@sistemazero/core/http'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import {
  type FamilyPauseReturnSource,
  FamilyPauseReturnUnavailableError,
} from '../../domain/subscription-pause/family-return.port'

/** Payments → Gateway(HMAC próprio) → Funnel. Sem identidade humana/contato no protocolo. */
export function createFamilyPauseReturnSource(options: {
  gatewayUrl: string
  hmacSecret: string
  fetchImpl?: typeof fetch
  clock?: () => Date
}): FamilyPauseReturnSource {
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
  const fetchImpl = options.fetchImpl ?? fetch,
    clock = options.clock ?? (() => new Date())
  return {
    async read(raw) {
      const started = clock().getTime(),
        monotonic = performance.now()
      let last = started,
        deadline = started + FAMILY_PAUSE_WINDOW_MS,
        closed = false
      const current = () => {
        const now = clock().getTime(),
          elapsed = performance.now() - monotonic
        if (
          closed ||
          !Number.isFinite(now) ||
          now < last ||
          now >= deadline ||
          elapsed >= FAMILY_PAUSE_WINDOW_MS
        ) {
          closed = true
          throw new FamilyPauseReturnUnavailableError()
        }
        last = now
        return Math.max(1, Math.floor(Math.min(deadline - now, FAMILY_PAUSE_WINDOW_MS - elapsed)))
      }
      try {
        const request = FamilyPauseReturnRequestSchema.parse(raw),
          body = JSON.stringify(request),
          timestamp = Math.floor(Date.now() / 1000)
        const signal = AbortSignal.timeout(current())
        const response = await fetchImpl(`${url.origin}${FAMILY_PAUSE_RETURN_PATH}`, {
          method: 'POST',
          body,
          signal,
          redirect: 'error',
          cache: 'no-store',
          headers: {
            'content-type': 'application/json',
            'x-consumer-id': 'payments',
            'x-signature': `t=${timestamp},v1=${signHmac(options.hmacSecret, canonicalHmacMessage({ method: 'POST', path: FAMILY_PAUSE_RETURN_PATH, body }), timestamp)}`,
          },
        })
        if (response.status !== 200) {
          await response.body?.cancel()
          throw new FamilyPauseReturnUnavailableError()
        }
        current()
        const answer = FamilyPauseReturnResponseSchema.parse(
          await readJsonBodyWithLimit(response, FAMILY_PAUSE_BODY_LIMIT, signal),
        )
        current()
        if (
          JSON.stringify(answer.request) !== JSON.stringify(request) ||
          Date.parse(answer.checkedAt) > last
        )
          throw new FamilyPauseReturnUnavailableError()
        deadline = Math.min(deadline, Date.parse(answer.validUntil))
        current()
        return {
          hasFundedBase: answer.hasFundedBase,
          assertCurrent() {
            current()
          },
        }
      } catch {
        throw new FamilyPauseReturnUnavailableError()
      }
    },
  }
}

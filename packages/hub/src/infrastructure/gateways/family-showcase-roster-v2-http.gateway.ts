import {
  FAMILY_SHOWCASE_ROSTER_V2_PATH,
  FamilyShowcaseRosterV2Schema,
} from '@sistemazero/core/family-membership'
import type { FamilyShowcaseRosterV2Source } from '../../domain/ports/family-showcase-roster-v2-source.port'
export function createFamilyShowcaseRosterV2HttpGateway(options: {
  baseUrl: string
  internalToken: string
  timeoutMs: number
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): FamilyShowcaseRosterV2Source {
  const url = new URL(FAMILY_SHOWCASE_ROSTER_V2_PATH, options.baseUrl)
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    !options.internalToken ||
    !(options.timeoutMs > 0)
  )
    throw new Error('Fonte de família inválida.')
  return {
    async read(request, window) {
      const remaining = Math.floor(Date.parse(request.window.validUntil) - window.assertCurrent())
      const response = await (options.fetchImpl ?? fetch)(url, {
        method: 'POST',
        cache: 'no-store',
        redirect: 'error',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': options.internalToken,
          'x-consumer-id': 'hub',
        },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(Math.max(1, Math.min(options.timeoutMs, remaining))),
      })
      window.assertCurrent()
      if (response.status !== 200) throw new Error('Fonte de família indisponível.')
      const frame = FamilyShowcaseRosterV2Schema.parse(await response.json())
      window.assertCurrent()
      return frame
    },
  }
}

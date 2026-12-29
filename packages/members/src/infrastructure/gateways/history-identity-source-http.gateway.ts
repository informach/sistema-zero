import {
  HistoryIdentityInspectionRequestSchema,
  HistoryIdentityInspectionSchema,
} from '@sistemazero/core/learning-identity'
import {
  captureHistoryIdentitySource,
  HistoryIdentitySourceUnavailableError,
} from '../../domain/conversations/history-identity-source'
import type { HistoryIdentitySource } from '../../domain/ports/history-identity-source.port'

/** Prepared private consumer; no DI before confirming the actual Auth producer rollout. */
export function createHistoryIdentitySourceHttpGateway(options: {
  baseUrl: string
  internalToken: string | undefined
  clock: () => Date
  timeoutMs?: number
  fetchImpl?: (url: URL, init?: RequestInit) => Promise<Response>
}): HistoryIdentitySource {
  const url = new URL('/auth/internal/learning-history-identities', options.baseUrl),
    send = options.fetchImpl ?? fetch
  if (!['http:', 'https:'].includes(url.protocol))
    throw new Error('URL das fontes de identidade inválida.')
  return {
    async inspect(input) {
      const request = HistoryIdentityInspectionRequestSchema.parse(input),
        started = options.clock().getTime()
      if (!options.internalToken?.trim() || !Number.isFinite(started))
        throw new HistoryIdentitySourceUnavailableError()
      try {
        const response = await send(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(options.timeoutMs ?? 2000),
        })
        if (response.status !== 200) throw new HistoryIdentitySourceUnavailableError()
        const result = HistoryIdentityInspectionSchema.parse(await response.json()),
          completed = options.clock().getTime()
        if (!Number.isFinite(completed) || completed < started)
          throw new HistoryIdentitySourceUnavailableError()
        return captureHistoryIdentitySource(result, request, options.clock).inspection
      } catch {
        throw new HistoryIdentitySourceUnavailableError()
      }
    },
  }
}

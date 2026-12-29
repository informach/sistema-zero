import {
  AdultRemovalPurposeRequestSchema,
  AdultRemovalPurposeSchema,
} from '@sistemazero/core/account-removal/purpose'
import {
  type AdultRemovalPurposeSource,
  AdultRemovalPurposeUnavailableError,
  captureAdultRemovalPurpose,
} from '../../domain/account-removal/adult-removal'

/** Fonte privada do Auth, S2S direto. Qualquer falha vira indisponível, nunca ausência. */
export function createAdultRemovalPurposeHttpGateway(options: {
  baseUrl: string
  internalToken: string
  timeoutMs?: number
  fetchImpl?: (url: URL, init?: RequestInit) => Promise<Response>
  clock: () => Date
}): AdultRemovalPurposeSource {
  const url = new URL('/auth/internal/adult-removal-purpose', options.baseUrl),
    send = options.fetchImpl ?? fetch
  if (!['http:', 'https:'].includes(url.protocol))
    throw new Error('URL do propósito adulto inválida.')
  return {
    async read(input) {
      const request = AdultRemovalPurposeRequestSchema.parse(input),
        started = options.clock().getTime()
      if (!options.internalToken.trim() || !Number.isFinite(started))
        throw new AdultRemovalPurposeUnavailableError()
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
        if (response.status !== 200) throw new AdultRemovalPurposeUnavailableError()
        const result = AdultRemovalPurposeSchema.parse(await response.json()),
          completed = options.clock().getTime()
        if (!Number.isFinite(completed) || completed < started)
          throw new AdultRemovalPurposeUnavailableError()
        return captureAdultRemovalPurpose(result, request, options.clock).facts
      } catch {
        throw new AdultRemovalPurposeUnavailableError()
      }
    },
  }
}

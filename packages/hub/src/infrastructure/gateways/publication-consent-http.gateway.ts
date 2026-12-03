import { CurrentConsentStateSchema } from '@sistemazero/core/consents'
import type {
  PublicationConsentSource,
  PublicationConsentState,
} from '../../domain/ports/publication-consent.port'

/**
 * P1-14: estado atual de `social_publication` (contexto `platform`) no Auth, S2S direto, a cada
 * publicação. Qualquer falha, resposta fora do contrato ou janela vencida vira indisponível.
 */
export function createPublicationConsentHttpGateway(options: {
  baseUrl: string
  internalToken: string
  timeoutMs?: number
  fetchImpl?: (url: URL, init?: RequestInit) => Promise<Response>
  clock?: () => Date
}): PublicationConsentSource {
  const url = new URL('/auth/internal/consent-state', options.baseUrl)
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('URL de consentimento inválida.')
  if (!options.internalToken.trim()) throw new Error('Token interno de consentimento obrigatório.')
  const send = options.fetchImpl ?? fetch
  const clock = options.clock ?? (() => new Date())
  return {
    async current(profileId): Promise<PublicationConsentState> {
      const selection = {
        profileId,
        purpose: 'social_publication',
        context: { kind: 'platform' },
      } as const
      try {
        const response = await send(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(selection),
          signal: AbortSignal.timeout(options.timeoutMs ?? 2_000),
        })
        if (response.status !== 200) return 'temporarily_unavailable'
        const result = CurrentConsentStateSchema.parse(await response.json())
        if (
          result.selection.profileId !== profileId ||
          result.selection.purpose !== 'social_publication' ||
          result.selection.context.kind !== 'platform' ||
          Date.parse(result.validUntil) <= clock().getTime()
        )
          return 'temporarily_unavailable'
        return result.state
      } catch {
        return 'temporarily_unavailable'
      }
    },
  }
}

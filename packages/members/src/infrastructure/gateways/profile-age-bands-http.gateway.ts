import {
  PROFILE_AGE_BANDS_MAX,
  ProfileAgeBandsRequestSchema,
  ProfileAgeBandsResponseSchema,
} from '@sistemazero/core/age-bands'
import type { ProfileAgeBandSource } from '../../domain/ports/learner-band-sources.port'

const PATH = '/auth/internal/profiles/age-bands'

/** A resposta vale só com um item por perfil pedido, na mesma ordem. */
function sameProfiles(asked: readonly string[], got: readonly { profileId: string }[]): boolean {
  return asked.length === got.length && asked.every((id, index) => got[index]?.profileId === id)
}

/**
 * Trilhas por faixa (T4): a faixa pela idade, S2S direto no Auth (token interno, consumidor
 * `members`; a guarda das leituras de fato recusa qualquer outra origem). Até 100 perfis por pedido.
 * Sem configuração, rede, prazo, status diferente de 200 ou resposta torta = `null`.
 */
export function createProfileAgeBandsHttpGateway(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  timeoutMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}): ProfileAgeBandSource {
  const doFetch = options.fetchImpl ?? fetch
  return {
    async read(profileIds, signal) {
      if (!options.baseUrl?.trim() || !options.internalToken?.trim()) return null
      if (profileIds.length === 0 || profileIds.length > PROFILE_AGE_BANDS_MAX) return null
      const request = ProfileAgeBandsRequestSchema.safeParse({ profileIds: [...profileIds] })
      if (!request.success) return null
      // O serviço responde um item por perfil, sem repetir: o pedido também vai sem repetição.
      const ids = [...new Set(request.data.profileIds)]
      const controller = new AbortController()
      // AbortController + clearTimeout (não AbortSignal.timeout): o timer de fábrica pendura o teste.
      const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 3_000)
      try {
        const response = await doFetch(`${options.baseUrl.replace(/\/+$/, '')}${PATH}`, {
          method: 'POST',
          redirect: 'error',
          cache: 'no-store',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
            'x-consumer-id': 'members',
          },
          body: JSON.stringify({ profileIds: ids }),
          signal: signal ? AbortSignal.any([controller.signal, signal]) : controller.signal,
        })
        if (response.status !== 200) return null
        const parsed = ProfileAgeBandsResponseSchema.safeParse(await response.json())
        if (!parsed.success) return null
        return sameProfiles(ids, parsed.data.bands) ? parsed.data : null
      } catch {
        return null
      } finally {
        clearTimeout(timer)
      }
    },
  }
}

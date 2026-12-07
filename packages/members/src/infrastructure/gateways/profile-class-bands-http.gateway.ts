import {
  PROFILE_CLASS_BANDS_MAX,
  ProfileClassBandsRequestSchema,
  ProfileClassBandsResponseSchema,
} from '@sistemazero/core/institutions'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import type { ProfileClassBandSource } from '../../domain/ports/learner-band-sources.port'

const PATH = '/institutions/internal/profile-class-bands'

function sameProfiles(asked: readonly string[], got: readonly { profileId: string }[]): boolean {
  return asked.length === got.length && asked.every((id, index) => got[index]?.profileId === id)
}

/**
 * Trilhas por faixa (T4): a turma vigente e o piso de cada perfil, perguntados ao serviço das
 * escolas pela borda (HMAC do consumidor `members`, molde de `school-class-session-http.gateway.ts`).
 * Até 100 perfis. Rede, prazo, status diferente de 200 ou resposta torta = `null` (indisponível).
 */
export function createProfileClassBandsHttpGateway(options: {
  gatewayUrl: string
  hmacSecret: string
  timeoutMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}): ProfileClassBandSource {
  const doFetch = options.fetchImpl ?? fetch
  const baseUrl = options.gatewayUrl.replace(/\/+$/, '')
  return {
    async read(profileIds, signal) {
      if (profileIds.length === 0 || profileIds.length > PROFILE_CLASS_BANDS_MAX) return null
      const request = ProfileClassBandsRequestSchema.safeParse({ profileIds: [...profileIds] })
      if (!request.success) return null
      // O serviço responde um item por perfil, sem repetir: o pedido também vai sem repetição.
      const ids = [...new Set(request.data.profileIds)]
      const body = JSON.stringify({ profileIds: ids })
      const ts = Math.floor(Date.now() / 1000)
      const signature = signHmac(
        options.hmacSecret,
        canonicalHmacMessage({ method: 'POST', path: PATH, body }),
        ts,
      )
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 3_000)
      try {
        const response = await doFetch(`${baseUrl}${PATH}`, {
          method: 'POST',
          redirect: 'error',
          headers: {
            'content-type': 'application/json',
            'x-consumer-id': 'members',
            'x-signature': `t=${ts},v1=${signature}`,
          },
          body,
          signal: signal ? AbortSignal.any([controller.signal, signal]) : controller.signal,
        })
        if (response.status !== 200) return null
        const parsed = ProfileClassBandsResponseSchema.safeParse(await response.json())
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

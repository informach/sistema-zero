import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import type { SchoolWorkshopAuthoritySource } from '../../domain/ports/school-workshop-authority.port'

const PATH = '/institutions/internal/school-workshops/authority'

/**
 * Oficinas da escola E-6: a delegação de agora de quem conduz, perguntada ao serviço das escolas
 * pela borda (HMAC do consumidor `members`, molde de `school-class-session-http.gateway.ts`). Só
 * `{allowed: true}` libera; rede, prazo, outro status ou resposta torta = `null` (indisponível).
 */
export function createSchoolWorkshopAuthorityHttpGateway(options: {
  gatewayUrl: string
  hmacSecret: string
  timeoutMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}): SchoolWorkshopAuthoritySource {
  const doFetch = options.fetchImpl ?? fetch
  const baseUrl = options.gatewayUrl.replace(/\/+$/, '')
  return {
    async allows(institutionId, query) {
      const body = JSON.stringify({ institutionId, ...query })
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
          signal: controller.signal,
        })
        if (response.status !== 200) return null
        const view = (await response.json().catch(() => null)) as { allowed?: unknown } | null
        return typeof view?.allowed === 'boolean' ? view.allowed : null
      } catch {
        return null
      } finally {
        clearTimeout(timer)
      }
    },
  }
}

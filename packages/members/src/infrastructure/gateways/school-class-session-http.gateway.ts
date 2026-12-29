import type { SchoolClassSessionStatusView } from '@sistemazero/core/institutions'
import {
  isSchoolProfileNotInClass,
  parseSchoolClassSessionStatus,
} from '@sistemazero/core/institutions'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import type { SchoolClassSessionSource } from '../../domain/ports/school-zappy.port'

const PATH = '/institutions/internal/class-sessions/status'

/**
 * E6: a regra do Zappy da escola. O Members pergunta ao serviço das escolas, pela borda (HMAC do
 * consumidor `members`, molde do cliente de mensagens), o estado da turma do perfil naquela escola:
 * o ano, a regra e se a conversa vale agora (`zappyOn`). Só o 404 com o código próprio do serviço
 * das escolas (`SCHOOL_PROFILE_NOT_IN_CLASS`) quer dizer que o perfil não está numa turma da escola
 * (`'none'`). Qualquer outro 404 (a borda sem as rotas do serviço das escolas montadas, por exemplo),
 * rede, prazo ou resposta torta = `null` (indisponível, nunca liberado).
 */
export function createSchoolClassSessionHttpGateway(options: {
  gatewayUrl: string
  hmacSecret: string
  timeoutMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}): SchoolClassSessionSource {
  const doFetch = options.fetchImpl ?? fetch
  const baseUrl = options.gatewayUrl.replace(/\/+$/, '')
  return {
    async status(
      institutionId: string,
      profileId: string,
    ): Promise<SchoolClassSessionStatusView | 'none' | null> {
      const body = JSON.stringify({ institutionId, profileId })
      const ts = Math.floor(Date.now() / 1000)
      const signature = signHmac(
        options.hmacSecret,
        canonicalHmacMessage({ method: 'POST', path: PATH, body }),
        ts,
      )
      const controller = new AbortController()
      // AbortController + clearTimeout (não AbortSignal.timeout): o timer de fábrica pendura o teste.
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
        if (response.status === 404)
          return isSchoolProfileNotInClass(await response.json().catch(() => null)) ? 'none' : null
        if (response.status !== 200) return null
        const status = parseSchoolClassSessionStatus(await response.json())
        return status && status.institutionId === institutionId ? status : null
      } catch {
        return null
      } finally {
        clearTimeout(timer)
      }
    },
  }
}

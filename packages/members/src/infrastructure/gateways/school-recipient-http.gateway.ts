import {
  parseSchoolStudentRecipient,
  type SchoolStudentRecipientRequest,
  type SchoolStudentRecipientView,
} from '@sistemazero/core/institutions'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import type { SchoolRecipientSource } from '../../domain/ports/school-student-lessons.port'

const PATH = '/institutions/internal/school-student/recipient'

/**
 * Lote K (Sistema Zero Escola): antes de gravar a tentativa da escola na atividade da biblioteca
 * (sem conta nem família), o Members pergunta ao serviço das escolas, pela borda (HMAC do consumidor
 * `members`, molde da regra do Zappy), quem recebeu a atividade: a matrícula ativa do perfil da
 * sessão do crachá, o `recipientId` e a revisão presa. 404 = não recebeu (`'not_found'`); qualquer
 * outra resposta, rede ou prazo = `null` (não confere, nunca libera). A resposta de outra escola,
 * atividade ou forma também vira `null`.
 */
export function createSchoolRecipientHttpGateway(options: {
  gatewayUrl: string
  hmacSecret: string
  timeoutMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}): SchoolRecipientSource {
  const doFetch = options.fetchImpl ?? fetch
  const baseUrl = options.gatewayUrl.replace(/\/+$/, '')
  return {
    async confirm(
      input: SchoolStudentRecipientRequest,
    ): Promise<SchoolStudentRecipientView | 'not_found' | null> {
      const body = JSON.stringify({
        institutionId: input.institutionId,
        profileId: input.profileId,
        activityId: input.activityId,
      })
      const ts = Math.floor(Date.now() / 1000)
      const signature = signHmac(
        options.hmacSecret,
        canonicalHmacMessage({ method: 'POST', path: PATH, body }),
        ts,
      )
      const controller = new AbortController()
      // AbortController + clearTimeout (não AbortSignal.timeout): o timer de fábrica pendura o teste.
      const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 5_000)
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
        if (response.status === 404) {
          // Só o 404 do serviço das escolas (com o código dele) é "não recebeu"; o da borda sem a
          // rota montada é indisponível.
          const error = (await response.json().catch(() => null)) as {
            error?: { code?: unknown }
          } | null
          return error?.error?.code === 'SCHOOL_NOT_FOUND' ? 'not_found' : null
        }
        if (response.status !== 200) return null
        const view = parseSchoolStudentRecipient(await response.json().catch(() => null))
        return view &&
          view.institutionId === input.institutionId.toLowerCase() &&
          view.activityId === input.activityId.toLowerCase()
          ? view
          : null
      } catch {
        return null
      } finally {
        clearTimeout(timer)
      }
    },
  }
}

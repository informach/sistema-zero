import {
  parseSchoolStudentLessonAssignment,
  type SchoolStudentLessonAssignmentRequest,
} from '@sistemazero/core/institutions'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import type { SchoolLessonAssignmentSource } from '../../domain/ports/school-lesson-assignment.port'

const PATH = '/institutions/internal/school-student/lesson-assignment'

/**
 * Revisão do C2 (Sistema Zero Escola): pergunta ao serviço das escolas, pela borda (HMAC do
 * consumidor `members`, o molde de `school-recipient-http.gateway.ts`), se o perfil da sessão do
 * crachá recebeu uma atividade aberta da Jornada para esta aula. A pergunta acontece dentro da
 * janela curta da autorização da aula, então o prazo padrão é curto (1 s). Só `200` com
 * `{assigned: true, assignmentId}` exato vira `true`; o resto (recusa, 404, rede, prazo, outra
 * forma) é `false` e mantém a trava.
 */
export function createSchoolLessonAssignmentHttpGateway(options: {
  gatewayUrl: string
  hmacSecret: string
  timeoutMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}): SchoolLessonAssignmentSource {
  const doFetch = options.fetchImpl ?? fetch
  const baseUrl = options.gatewayUrl.replace(/\/+$/, '')
  return {
    async assigned(input: SchoolStudentLessonAssignmentRequest): Promise<boolean> {
      const body = JSON.stringify({
        institutionId: input.institutionId.toLowerCase(),
        profileId: input.profileId.toLowerCase(),
        lessonId: input.lessonId.toLowerCase(),
      })
      const ts = Math.floor(Date.now() / 1000)
      const signature = signHmac(
        options.hmacSecret,
        canonicalHmacMessage({ method: 'POST', path: PATH, body }),
        ts,
      )
      const controller = new AbortController()
      // O prazo vale para a resposta inteira (cabeçalhos e corpo), mesmo que o transporte ignore o
      // sinal. AbortController + clearTimeout (não AbortSignal.timeout): o timer de fábrica
      // pendura o teste.
      const expired = new Promise<never>((_resolve, reject) => {
        controller.signal.addEventListener('abort', () => reject(new Error('prazo')), {
          once: true,
        })
      })
      const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 1_000)
      try {
        const response = await Promise.race([
          doFetch(`${baseUrl}${PATH}`, {
            method: 'POST',
            redirect: 'error',
            headers: {
              'content-type': 'application/json',
              'x-consumer-id': 'members',
              'x-signature': `t=${ts},v1=${signature}`,
            },
            body,
            signal: controller.signal,
          }),
          expired,
        ])
        if (response.status !== 200) return false
        const raw = await Promise.race([response.json().catch(() => null), expired])
        return parseSchoolStudentLessonAssignment(raw)?.assigned === true
      } catch {
        return false
      } finally {
        clearTimeout(timer)
      }
    },
  }
}

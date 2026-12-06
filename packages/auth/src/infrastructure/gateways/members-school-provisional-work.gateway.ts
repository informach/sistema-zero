import {
  SchoolProvisionalWorkReceiptSchema,
  SchoolProvisionalWorkRequestSchema,
} from '@sistemazero/core/profile-admission/institutional-admission'
import type { SchoolProvisionalWorkReader } from '../../domain/ports/school-provisional-work.port'

/**
 * Revisão final da Escola: pergunta ao Members se o perfil provisório já tem trabalho da escola,
 * pela rota privada direta `POST /members/internal/kids-journey/school-provisional-work` e pela
 * credencial dedicada da admissão (a mesma do worker de admissão: só o Auth a tem). Qualquer coisa
 * fora do recibo do mesmo perfil é erro, nunca "sem trabalho".
 */
export function createMembersSchoolProvisionalWorkGateway(options: {
  baseUrl: string
  admissionToken: string | undefined
  timeoutMs: number
  fetchImpl?: typeof fetch
}): SchoolProvisionalWorkReader {
  const baseUrl = options.baseUrl.replace(/\/$/, '')
  const doFetch = options.fetchImpl ?? fetch
  return {
    async hasWork(profileId) {
      if (!options.admissionToken) throw new Error('Profile admission credential is not configured')
      const request = SchoolProvisionalWorkRequestSchema.parse({
        purpose: 'school_provisional_work_v1',
        profileId,
      })
      const response = await doFetch(
        `${baseUrl}/members/internal/kids-journey/school-provisional-work`,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.admissionToken,
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(options.timeoutMs),
        },
      )
      if (!response.ok) throw new Error(`School provisional work failed (${response.status})`)
      const receipt = SchoolProvisionalWorkReceiptSchema.parse(await response.json())
      if (receipt.profileId !== request.profileId)
        throw new Error('School provisional work answered another profile')
      return receipt.hasWork
    },
  }
}

import {
  SchoolProvisionalWorkBatchReceiptSchema,
  SchoolProvisionalWorkBatchRequestSchema,
  SchoolProvisionalWorkReceiptSchema,
  SchoolProvisionalWorkRequestSchema,
} from '@sistemazero/core/profile-admission/institutional-admission'
import type { SchoolProvisionalWorkBatchReader } from '../../domain/ports/school-provisional-work.port'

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
}): SchoolProvisionalWorkBatchReader {
  const baseUrl = options.baseUrl.replace(/\/$/, '')
  const doFetch = options.fetchImpl ?? fetch
  async function read(path: string, request: unknown): Promise<unknown> {
    if (!options.admissionToken) throw new Error('Profile admission credential is not configured')
    const response = await doFetch(`${baseUrl}/members/internal/kids-journey/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-internal-token': options.admissionToken },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(options.timeoutMs),
    })
    if (!response.ok) throw new Error(`School provisional work failed (${response.status})`)
    return response.json()
  }
  return {
    async hasWork(profileId) {
      const request = SchoolProvisionalWorkRequestSchema.parse({
        purpose: 'school_provisional_work_v1',
        profileId,
      })
      const receipt = SchoolProvisionalWorkReceiptSchema.parse(
        await read('school-provisional-work', request),
      )
      if (receipt.profileId !== request.profileId)
        throw new Error('School provisional work answered another profile')
      return receipt.hasWork
    },
    async hasWorkBatch(profileIds) {
      const request = SchoolProvisionalWorkBatchRequestSchema.parse({
        purpose: 'school_provisional_work_batch_v1',
        profileIds,
      })
      const receipt = SchoolProvisionalWorkBatchReceiptSchema.parse(
        await read('school-provisional-work/batch', request),
      )
      if (
        receipt.items.length !== request.profileIds.length ||
        receipt.items.some((entry, index) => entry.profileId !== request.profileIds[index])
      )
        throw new Error('School provisional work answered another batch')
      return new Map(receipt.items.map((entry) => [entry.profileId, entry.hasWork]))
    },
  }
}

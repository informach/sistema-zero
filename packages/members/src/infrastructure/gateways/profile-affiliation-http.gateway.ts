import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { MAX_INSTITUTION_LINK_CLAIMS } from '@sistemazero/core/institutions'
import type { AffiliationFacts } from '@sistemazero/core/support-routing'
import { z } from 'zod'
import type { ProfileAffiliationDirectory } from '../../domain/ports/support-routing.port'

const CheckResponseSchema = z.object({ active: z.boolean(), links: z.array(z.unknown()) })

/**
 * Vínculos atuais do perfil para a ajuda geral (P1-14), com o que o Auth publica hoje:
 * - candidatos = vínculos de aluno do claim do token (a borda preenche; o navegador não manda);
 * - cada candidato é conferido na hora em `/auth/internal/institution-links/check`.
 *
 * Limitação registrada: um vínculo criado depois do token atual só aparece na renovação. Falta no
 * Auth a lista S2S dos vínculos e a preferência principal (P1-02/F2); até lá a principal é
 * `unknown` e perfil com vínculo ativo fica pendente. Falha do Auth = `unavailable`, nunca "sem
 * vínculo".
 */
export function createProfileAffiliationHttpDirectory(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  timeoutMs?: number
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}): ProfileAffiliationDirectory {
  const base = options.baseUrl?.replace(/\/$/, '')
  const token = options.internalToken?.trim()
  const doFetch = options.fetchImpl ?? fetch
  async function active(profileId: string, institutionId: string) {
    const url = new URL(`${base}/auth/internal/institution-links/check`)
    url.searchParams.set('subjectId', profileId)
    url.searchParams.set('institutionId', institutionId)
    url.searchParams.set('role', 'aluno')
    const response = await doFetch(url, {
      headers: { 'x-internal-token': token ?? '' },
      signal: AbortSignal.timeout(options.timeoutMs ?? 2_000),
    })
    if (!response.ok) throw new Error(`Vínculos responderam ${response.status}.`)
    return CheckResponseSchema.parse(await response.json()).active
  }
  return {
    async facts({ profileId, claimedInstitutionIds }): Promise<AffiliationFacts> {
      const candidates = [...new Set(claimedInstitutionIds.map((id) => id.toLowerCase()))].filter(
        (id) => IdentityUuidSchema.safeParse(id).success,
      )
      if (candidates.length === 0)
        return {
          state: 'known',
          activeInstitutionIds: [],
          principal: { state: 'not_applicable' },
          version: null,
        }
      if (!base || !token) return { state: 'unavailable' }
      try {
        const results = await Promise.all(candidates.map((id) => active(profileId, id)))
        const activeIds = candidates.filter((_, index) => results[index])
        // O token corta em 10 vínculos: com a lista cheia e nenhum ativo, pode haver um 11º ativo
        // fora dela. Sem a lista S2S do Auth, isso não vira "sem vínculo".
        if (activeIds.length === 0 && candidates.length >= MAX_INSTITUTION_LINK_CLAIMS)
          return { state: 'unavailable' }
        return {
          state: 'known',
          activeInstitutionIds: activeIds,
          principal: activeIds.length > 0 ? { state: 'unknown' } : { state: 'not_applicable' },
          version: null,
        }
      } catch {
        return { state: 'unavailable' }
      }
    },
  }
}

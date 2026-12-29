import 'server-only'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { collectCreationFamilies } from '@/app/(app)/minha-familia/criancas/nova/family-profile-recovery'
import { collectFamilyProfileSources } from '@/app/(app)/minha-familia/criancas/nova/family-profile-sources'
import { canViewParentArea } from '@/lib/parent-view-session'
import { resumirVagas } from '@/lib/vagas-do-pacote'
import { shell } from './shell-context'

/** Mesmo diretório e mesmas fontes do cadastro. O teto antigo do titular não
 * inclui a compra da família. Nunca some vagas de famílias diferentes. */
export async function lerVagasDoPacote(session: SessionUser | null) {
  if (!canViewParentArea(session)) return null
  const signal = AbortSignal.timeout(8000)
  async function page(path: string, cursor: string | null, limit: number) {
    const result = await shell.gateway.gatewayFetchReadonly<unknown>(path, {
      method: 'GET',
      signal,
      query: { limit, ...(cursor ? { cursor } : {}) },
    })
    if (result.status !== 200) throw new Error('Não foi possível conferir as vagas.')
    return result.body
  }
  try {
    const families = await collectCreationFamilies(
      (cursor) => page('/auth/parents/profile-creation-families', cursor, 20),
      signal,
    )
    if (!families.length) return null
    if (families.length !== 1 || !families[0]) return { kind: 'cadastro' } as const
    const { familyId } = families[0]
    const fontes = await collectFamilyProfileSources(
      familyId,
      (cursor) => page(`/members/parents/families/${familyId}/profile-sources`, cursor, 50),
      signal,
    )
    return resumirVagas(fontes)
  } catch {
    return { kind: 'indisponivel' } as const
  }
}

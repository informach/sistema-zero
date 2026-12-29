import type { LearnerToolsView } from '@sistemazero/core/creator-tools'
import { hasTool } from '@sistemazero/member-shell/lib/learner-tools'
import { isPrivilegedRole } from '@sistemazero/member-shell/lib/studio-tier'
import { hasStudioLanguageAchievement } from '@sistemazero/studio/course-language-access'

interface StudioProSession {
  role: string
  activeProfile?: unknown
}

export type StudioProAccessDecision =
  | { allowed: true }
  | {
      allowed: false
      code:
        | 'PROFILE_SESSION_REQUIRED'
        | 'STUDIO_ACCESS_REQUIRED'
        | 'STUDIO_PRO_TIER_REQUIRED'
        | 'JOURNEY_UNAVAILABLE'
        | 'CURRICULUM_UNAVAILABLE'
        | 'STUDIO_LANGUAGE_REQUIRED'
    }

/**
 * A autorização do modo Código precisa ser igual para a página e para a API.
 * O proxy só torna a navegação mais amigável; uma Route Handler é uma fronteira
 * pública e não pode depender do redirecionamento de seleção de perfil.
 *
 * ⚠️ Sempre exige PERFIL ativo, também na prévia da equipe. A sessão da conta é contexto de
 * responsável: o proxy a manda para `/pais` e o Gateway (`kidsMayAccess`) não deixa o contexto
 * `parent` ler gamificação nem o Studio, seja qual for o papel. A prévia da equipe acontece num
 * perfil da PRÓPRIA conta, a mesma regra do Members (`resolveKidsStaffPreviewActor`), que já a
 * entrega ao `/estudio` livre. Recusá-la aqui fazia o `/estudio` oferecer um Pro que esta rota
 * devolvia para a lista. A prévia só vale com papel de equipe na sessão.
 */
export function resolveStudioProAccess({
  session,
  studioAccess,
  tools,
  blocks,
  language,
}: {
  session: StudioProSession | null
  studioAccess: boolean
  /** As ferramentas da faixa (`tools` do Members); `null` = leitura falhou. */
  tools: LearnerToolsView | null
  blocks: readonly string[] | null
  /** Shared page has not loaded its document yet; JS dependencies already know their language. */
  language: 'javascript' | 'any'
}): StudioProAccessDecision {
  if (!session?.activeProfile) return { allowed: false, code: 'PROFILE_SESSION_REQUIRED' }
  if (!studioAccess) return { allowed: false, code: 'STUDIO_ACCESS_REQUIRED' }
  if (!tools) return { allowed: false, code: 'JOURNEY_UNAVAILABLE' }
  // Defesa em profundidade: o catálogo da equipe vem do Members só para a equipe; nunca o aceite
  // de outro papel.
  const staff = tools.catalog === 'all'
  if (staff && !isPrivilegedRole(session.role))
    return { allowed: false, code: 'STUDIO_PRO_TIER_REQUIRED' }
  if (!hasTool(tools, 'studio') || !hasTool(tools, 'pro')) {
    return { allowed: false, code: 'STUDIO_PRO_TIER_REQUIRED' }
  }
  if (!staff) {
    if (blocks === null) return { allowed: false, code: 'CURRICULUM_UNAVAILABLE' }
    if (
      !hasStudioLanguageAchievement('javascript', blocks) &&
      !(language === 'any' && hasStudioLanguageAchievement('python', blocks))
    )
      return { allowed: false, code: 'STUDIO_LANGUAGE_REQUIRED' }
  }
  return { allowed: true }
}

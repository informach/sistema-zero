import { studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import 'server-only'
import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  type CreativeTool,
  type CreativeToolState,
  creativeToolState,
} from '@sistemazero/core/creator-tools'
import { kidsJourneyAccess } from '@sistemazero/member-shell/lib/kids-journey-access'
import { learnerToolsForSession } from '@sistemazero/member-shell/lib/learner-tools'
import { cache } from 'react'
import {
  checkCreativeToolsAccessReadonly,
  getGamificationReadonly,
  getStudioUnlocksReadonly,
  listMyCourses,
} from './members'
import { getSession } from './session'
import { studioGate } from './studio-gate'

export interface KidsCreativeTool {
  id: CreativeTool
  owned: boolean | null
  /** Pelas ferramentas da faixa; a pendência de currículo nunca tira a ferramenta. */
  state: CreativeToolState['state']
  /** A faixa em que a ferramenta chega (só `band-locked`; `null` = nenhuma faixa à frente traz). */
  opensAt: AgeBand | null
  studioCurriculum?: 'ready' | 'empty' | 'unavailable'
}

/**
 * Trilhas por faixa (T8): as ferramentas de criação da criança por pedido, com a posse de cada
 * produto. A régua é a das ferramentas da faixa (`tools` do Members), a mesma do menu, das páginas
 * e do Arquipélago. `journey` segue só para as telas de currículo da Jornada até o lote U1.
 */
export const getCreativeTools = cache(async () => {
  const [access, gamification, session] = await Promise.all([
    checkCreativeToolsAccessReadonly().catch(() => null),
    getGamificationReadonly({ withRanking: true }).catch(() => null),
    getSession(),
  ])
  const body = gamification?.status === 200 ? gamification.body : null
  const learner = learnerToolsForSession(body, session)
  const journey = kidsJourneyAccess(body)
  const toolIds: CreativeTool[] = ['estudio-completo', 'pinta', 'pensa', 'molda']
  const tools: KidsCreativeTool[] = toolIds.map((tool) => {
    const value = access?.body?.access?.[tool]
    const owned = access?.status === 200 && typeof value === 'boolean' ? value : null
    return { id: tool, owned, ...creativeToolState({ tool, owned, tools: learner }) }
  })
  const studio = tools.find((tool) => tool.id === 'estudio-completo')!
  if (studio.state === 'available') {
    // Reuse the entry gate, including known-block filtering. The team (`catalog: 'all'`) does
    // not read or reconcile a learner's curriculum.
    const unlocks =
      learner?.catalog === 'all' ? null : await getStudioUnlocksReadonly().catch(() => null)
    const gate = studioGate(learner, unlocks)
    studio.studioCurriculum =
      gate.kind === 'open' ? 'ready' : gate.kind === 'unavailable' ? 'unavailable' : 'empty'
  }
  // `gamification`: as chaves dos pais e a regra da escola (E6) para quem abre o Estúdio daqui.
  return { learner, journey, tools, gamification: body }
})

/** Creation hub retains globally earned tools and existing works even while curriculum is pending. */
export const getCreatorJourney = cache(async () => {
  const [tools, courses] = await Promise.all([
    getCreativeTools(),
    listMyCourses().catch(() => null),
  ])
  return {
    ...tools,
    courses: courses?.status === 200 ? studyCoursesOf(courses.body) : null,
    coursePreview:
      courses?.status === 200 && courses.body?.viewMode === 'content_preview'
        ? courses.body.courses
        : null,
  }
})

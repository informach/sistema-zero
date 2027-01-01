import 'server-only'
import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  type CreativeTool,
  type CreativeToolState,
  creativeToolState,
} from '@sistemazero/core/creator-tools'
import { learnerToolsForSession } from '@sistemazero/member-shell/lib/learner-tools'
import { cache } from 'react'
import {
  checkCreativeToolsAccessReadonly,
  getGamificationReadonly,
  getStudioUnlocksReadonly,
} from './members'
import { getSession } from './session'
import { studioGate } from './studio-gate'
import { studioToolsForSession } from './studio-preview'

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
 * e do Arquipélago.
 */
export const getCreativeTools = cache(async () => {
  const [access, gamification, session] = await Promise.all([
    checkCreativeToolsAccessReadonly().catch(() => null),
    // A faixa e as capacidades são obrigatórias. O placar mensal é opcional
    // e só é consultado ao abrir o menu, nunca para decidir acesso.
    getGamificationReadonly({ purpose: 'required' }).catch(() => null),
    getSession(),
  ])
  const body = gamification?.status === 200 ? gamification.body : null
  const learner = learnerToolsForSession(body, session)
  const studioTools = learner && (await studioToolsForSession(learner, session))
  const toolIds: CreativeTool[] = ['estudio-completo', 'pinta', 'pensa', 'molda']
  const tools: KidsCreativeTool[] = toolIds.map((tool) => {
    const value = access?.body?.access?.[tool]
    const owned = access?.status === 200 && typeof value === 'boolean' ? value : null
    const toolsForAge = tool === 'estudio-completo' ? studioTools : learner
    const ageGate = creativeToolState({ tool, owned: true, tools: toolsForAge })
    return {
      id: tool,
      owned,
      ...(ageGate.state === 'band-locked'
        ? ageGate
        : creativeToolState({ tool, owned, tools: toolsForAge })),
    }
  })
  const studio = tools.find((tool) => tool.id === 'estudio-completo')!
  if (studio.state === 'available') {
    // Reuse the entry gate, including known-block filtering. The team (`catalog: 'all'`) does
    // not read or reconcile a learner's curriculum.
    const unlocks =
      studioTools?.catalog === 'all' ? null : await getStudioUnlocksReadonly().catch(() => null)
    const gate = studioGate(studioTools, unlocks)
    studio.studioCurriculum =
      gate.kind === 'open' ? 'ready' : gate.kind === 'unavailable' ? 'unavailable' : 'empty'
  }
  // `gamification`: as chaves dos pais e a regra da escola (E6) para quem abre o Estúdio daqui.
  return { learner, tools, gamification: body }
})

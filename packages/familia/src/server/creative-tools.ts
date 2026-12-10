import 'server-only'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { learnerTools } from '@sistemazero/member-shell/lib/learner-tools'
import {
  canShowJavaScriptCreation,
  canShowPythonCreation,
  studioTierFromTools,
} from '@sistemazero/member-shell/server/studio-unlocks'
import { cache } from 'react'
import { getSession } from './session'
import { shell } from './shell-context'

export const getCreativeToolsState = cache(async () => {
  const [session, access, progress, unlocks] = await Promise.all([
    getSession(),
    shell.members.checkCreativeToolsAccessReadonly().catch(() => null),
    shell.members.getGamificationReadonly({ withRanking: true }).catch(() => null),
    shell.members.getStudioUnlocksReadonly().catch(() => null),
  ])
  // As ferramentas da faixa (Trilhas por faixa, T8): o adulto é Realizador; a equipe tem todas.
  const tools = progress?.status === 200 ? learnerTools(progress.body) : null
  if (
    !session ||
    access?.status !== 200 ||
    !access.body ||
    !tools ||
    unlocks?.status !== 200 ||
    !unlocks.body
  )
    return { kind: 'unavailable' as const }
  if (isReadonlyImpersonation(session)) return { kind: 'readonly' as const }
  const tier = studioTierFromTools(tools, unlocks.body.blocks)
  return {
    kind: 'ready' as const,
    session,
    access: access.body.access,
    // Virada, lote V6: onde as criações moram (a leitura de acesso diz só fora do legacy).
    creationSource: access.body.creationSource,
    tools,
    tier,
    showPythonCreation: canShowPythonCreation(session.role, unlocks.body.blocks),
    showJavaScriptCreation: canShowJavaScriptCreation(session.role, unlocks.body.blocks),
    studioAvailable:
      access.body.access['estudio-completo'] === true && tier.freeStudio && tier.hasPalette,
  }
})

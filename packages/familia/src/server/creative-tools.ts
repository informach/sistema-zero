import 'server-only'
import { familyStudioAdmin } from '@sistemazero/core/studio/session-access'
import { STUDIO_UNRELEASED_EXTENSION_IDS } from '@sistemazero/core/studio/unreleased-extensions'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { learnerTools } from '@sistemazero/member-shell/lib/learner-tools'
import { fullStudioTools } from '@sistemazero/member-shell/server/studio-team-preview'
import {
  canShowJavaScriptCreation,
  canShowPythonCreation,
  studioTierFromTools,
} from '@sistemazero/member-shell/server/studio-unlocks'
import { cache } from 'react'
import { getSession } from './session'
import { shell } from './shell-context'

export const getCreativeToolsState = cache(async () => {
  const sessionPromise = getSession()
  const [session, access, progress, blocks] = await Promise.all([
    sessionPromise,
    shell.members.checkCreativeToolsAccessReadonly().catch(() => null),
    shell.members.getGamificationReadonly({ withRanking: true }).catch(() => null),
    sessionPromise.then(async (user) => {
      if (user && familyStudioAdmin(user)) return []
      const unlocks = await shell.members.getStudioUnlocksReadonly().catch(() => null)
      return unlocks?.status === 200 ? unlocks.body?.blocks : null
    }),
  ])
  // A apresentação e as capacidades de estudo seguem Realizador, inclusive para a equipe.
  const tools = progress?.status === 200 ? learnerTools(progress.body) : null
  if (!session || access?.status !== 200 || !access.body || !tools || !blocks)
    return { kind: 'unavailable' as const }
  if (isReadonlyImpersonation(session)) return { kind: 'readonly' as const }
  const studioAdmin = familyStudioAdmin(session)
  const tier = studioTierFromTools(studioAdmin ? fullStudioTools(tools) : tools, blocks)
  if (studioAdmin)
    tier.allowedExtensions = tier.allowedExtensions.filter(
      (id) => !STUDIO_UNRELEASED_EXTENSION_IDS.includes(id),
    )
  return {
    kind: 'ready' as const,
    session,
    access: access.body.access,
    // Virada, lote V6: onde as criações moram (a leitura de acesso diz só fora do legacy).
    creationSource: access.body.creationSource,
    tools,
    tier,
    studioAdmin,
    showPythonCreation: studioAdmin || canShowPythonCreation(session.role, blocks),
    showJavaScriptCreation: studioAdmin || canShowJavaScriptCreation(session.role, blocks),
    studioAvailable:
      access.body.access['estudio-completo'] === true && tier.freeStudio && tier.hasPalette,
  }
})

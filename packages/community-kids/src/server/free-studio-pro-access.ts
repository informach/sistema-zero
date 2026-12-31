import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { learnerToolsForSession } from '@sistemazero/member-shell/lib/learner-tools'
import {
  checkCreativeToolsAccessReadonly,
  getGamificationReadonly,
  getStudioUnlocksReadonly,
} from '@/server/members'
import { getSession } from '@/server/session'
import { studioToolsForSession } from '@/server/studio-preview'
import { resolveStudioProAccess } from '@/server/studio-pro-access'
export const authorizeFreeStudioPro = async () => {
  const [session, access, progress, unlocks] = await Promise.all([
    getSession(),
    checkCreativeToolsAccessReadonly(),
    getGamificationReadonly({ purpose: 'required' }),
    getStudioUnlocksReadonly().catch(() => null),
  ])
  const learner = learnerToolsForSession(progress.body, session)
  if (
    access.status !== 200 ||
    progress.status !== 200 ||
    isReadonlyImpersonation(session) ||
    !resolveStudioProAccess({
      language: 'javascript',
      session,
      studioAccess: access.body?.access?.['estudio-completo'] === true,
      tools: learner && (await studioToolsForSession(learner, session)),
      blocks: unlocks?.status === 200 && unlocks.body ? unlocks.body.blocks : null,
    }).allowed
  )
    return Response.json(
      { error: { message: 'O Estúdio Pro não está liberado nesta sessão.' } },
      { status: 403 },
    )
  return { id: session!.id }
}

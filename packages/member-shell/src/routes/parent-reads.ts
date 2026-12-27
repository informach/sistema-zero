import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { documentMatchesParentSession, parentSessionOf } from '../lib/parent-session'
import type { FamilyLearnerList } from '../server/family-learner-list'
import type { ShellRoutesDeps } from './index'
import { createParentChildrenStatsRoute } from './parent-children-stats'

type Session = Pick<ShellRoutesDeps['session'], 'getSession'>
type Members = Pick<
  ShellRoutesDeps['members'],
  'getChildrenStats' | 'getChildControls' | 'getChildUsage' | 'getParentReportPrefs'
>

export function privateParentResponse(body: unknown, status: number) {
  return NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
}
export async function currentParentProfile(session: Session, req: Request, profileInput: string) {
  const user = await session.getSession()
  if (!user) return privateParentResponse({ error: { code: 'UNAUTHORIZED' } }, 401)
  const parent = parentSessionOf(user)
  if (!parent) return privateParentResponse({ error: { code: 'PARENT_SESSION_REQUIRED' } }, 403)
  if (!documentMatchesParentSession(req, parent))
    return privateParentResponse({ error: { code: 'SESSION_CHANGED' } }, 409)
  const id = IdentityUuidSchema.safeParse(profileInput)
  return id.success
    ? id.data
    : privateParentResponse(
        { error: { code: 'NOT_FOUND', message: 'Perfil não encontrado.' } },
        404,
      )
}

/** As páginas e as rotas HTTP compartilham a mesma guarda, sem montar os editores no servidor do Família. */
export function createParentReadRoutes({
  session,
  members,
  familyLearnerList,
}: {
  session: Session
  members: Members
  familyLearnerList: FamilyLearnerList
}) {
  const childrenStats = createParentChildrenStatsRoute({
    listProfiles: familyLearnerList,
    readStats: (ids) => members.getChildrenStats(ids),
  })

  const parentReportPrefs = {
    GET: async () => {
      const { status, body } = await members.getParentReportPrefs()
      return NextResponse.json(body ?? { disabled: false }, { status })
    },
  }
  const parentChildControls = {
    GET: async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const id = await currentParentProfile(session, req, (await ctx.params).id)
      if (id instanceof Response) return id
      const { status, body } = await members.getChildControls(id)
      return privateParentResponse(body ?? { error: { code: 'SERVICE_UNAVAILABLE' } }, status)
    },
  }
  /** Tempo de uso: sessão parental atual; read_progress é resolvido por Members/Auth. */
  const parentChildUsage = {
    GET: async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const id = await currentParentProfile(session, req, (await ctx.params).id)
      if (id instanceof Response) return id
      const { status, body } = await members.getChildUsage(id)
      return privateParentResponse(body ?? { error: { code: 'SERVICE_UNAVAILABLE' } }, status)
    },
  }

  return { childrenStats, parentChildControls, parentChildUsage, parentReportPrefs }
}

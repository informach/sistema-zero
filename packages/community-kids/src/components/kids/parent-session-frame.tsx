import { actorLabel } from '@sistemazero/member-shell/lib/act'
import { ImpersonationBanner } from '@sistemazero/member-shell/components/impersonation-banner'
import { redirect } from 'next/navigation'
import { canViewParentArea, isParentSupportView } from '@/lib/parent-view-session'
import { getSession } from '@/server/session'
import { SessionBoundary } from './session-boundary'

export async function ParentSessionFrame({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login/responsavel')
  if (isParentSupportView(session) && session.act)
    return (
      <>
        <ImpersonationBanner
          studentName={session.firstName}
          actorName={actorLabel(session.act)}
          mode="readonly"
          allowWrite={false}
        />
        {children}
      </>
    )
  if (!session.kids) redirect('/login/responsavel')
  return (
    <>
      <meta name="sz-session" content={session.kids.sessionId} />
      <SessionBoundary kind="parent" />
      {children}
    </>
  )
}

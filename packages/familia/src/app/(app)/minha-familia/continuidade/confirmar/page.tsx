import { redirect } from 'next/navigation'
import { ContinuityClaim } from '@/components/familia/continuity/continuity-claim'
import { CONTINUITY_CLAIM_PATH, loginHref } from '@/lib/login-next'
import { canViewParentArea } from '@/lib/parent-view-session'
import { getSession } from '@/server/session'
import { ParentShell } from '../../_components/parent-shell'

export const dynamic = 'force-dynamic'
export default async function ContinuityClaimPage() {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect(loginHref(CONTINUITY_CLAIM_PATH))
  return (
    <ParentShell active="continuidade" parentName={session.firstName} semAreaDaCrianca>
      <ContinuityClaim key={session.regularSessionId} userId={session.id} />
      <a className="sz-btn-outline self-start" href="/minha-familia/continuidade">
        Ver meu acesso e acompanhamento
      </a>
    </ParentShell>
  )
}

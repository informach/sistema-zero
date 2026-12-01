import { redirect } from 'next/navigation'
import { getSession } from '@/server/session'
import { ParentShell } from '../../_components/parent-shell'
import { ParentPageTitle } from '../../_components/parent-ui'
import { GuardianInvitationAcceptCard } from './guardian-invitation-accept-card'

export const dynamic = 'force-dynamic'
export default async function GuardianInvitationAcceptPage() {
  const session = await getSession()
  if (session?.kids?.kind !== 'parent' || session.act)
    redirect('/login/responsavel?next=%2Fpais%2Fresponsaveis%2Fconvite')
  return (
    <ParentShell active="familia" parentName={session.firstName}>
      <ParentPageTitle
        title="Confira seu convite"
        text="Você escolhe se deseja acompanhar esta criança com as permissões abaixo."
      />
      <GuardianInvitationAcceptCard />
    </ParentShell>
  )
}

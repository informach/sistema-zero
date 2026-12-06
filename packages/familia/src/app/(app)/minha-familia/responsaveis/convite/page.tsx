import { redirect } from 'next/navigation'
import { GUARDIAN_INVITATION_ACCEPT, loginHref } from '@/lib/login-next'
import { canViewParentArea } from '@/lib/parent-view-session'
import { getSession } from '@/server/session'
import { ParentShell } from '../../_components/parent-shell'
import { ParentPageTitle } from '../../_components/parent-ui'
import { GuardianInvitationAcceptCard } from './guardian-invitation-accept-card'

export const dynamic = 'force-dynamic'

/**
 * O aceite do convite de outro responsável no Família (proposta Família #32): a própria conta
 * adulta, fora do suporte. O convite vem da aba (guardado pela entrada `/convite/responsavel`).
 */
export default async function GuardianInvitationAcceptPage() {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect(loginHref(GUARDIAN_INVITATION_ACCEPT))
  return (
    <ParentShell active="familia" parentName={session.firstName}>
      <ParentPageTitle
        title="Confira o seu convite"
        text="Você escolhe se quer acompanhar esta criança com as permissões abaixo."
      />
      <GuardianInvitationAcceptCard />
    </ParentShell>
  )
}

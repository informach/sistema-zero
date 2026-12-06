import { AuthSplitShell } from '@/components/community/auth-split-shell'
import { GuardianInvitationEntry } from './guardian-invitation-entry'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Convite para acompanhar', robots: { index: false } }

/**
 * A entrada do link de convite de outro responsável (proposta Família #32): o segredo vem no
 * fragmento (`#token=`), fica só nesta aba e a pessoa entra com a conta dela ou cria uma, e depois
 * confere a criança e as permissões antes de aceitar.
 */
export default function GuardianInvitationEntryPage() {
  return (
    <AuthSplitShell>
      <GuardianInvitationEntry />
    </AuthSplitShell>
  )
}

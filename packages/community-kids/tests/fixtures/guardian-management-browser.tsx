import { createRoot } from 'react-dom/client'
import { GuardianInvitationEntry } from '../../src/app/convite/responsavel/guardian-invitation-entry'
import { ParentPageTitle } from '../../src/app/pais/_components/parent-ui'
import { GuardianInvitationAcceptCard } from '../../src/app/pais/responsaveis/convite/guardian-invitation-accept-card'
import { AuthSplitShell } from '../../src/components/kids/auth-split-shell'

/**
 * A entrada do convite de responsável e o aceite, que ficaram no Kids. Gerenciar os responsáveis
 * mudou para o Família (`packages/familia/tests/fixtures/guardian-management-browser.tsx`).
 */
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  window.location.pathname === '/convite/responsavel' ? (
    <AuthSplitShell>
      <GuardianInvitationEntry />
    </AuthSplitShell>
  ) : (
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
      <ParentPageTitle
        title="Confira seu convite"
        text="Cada criança conserva seu perfil e sua história."
      />
      <GuardianInvitationAcceptCard />
    </main>
  ),
)

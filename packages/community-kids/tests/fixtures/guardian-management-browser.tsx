import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import { createRoot } from 'react-dom/client'
import { GuardianInvitationEntry } from '../../src/app/convite/responsavel/guardian-invitation-entry'
import { ParentPageTitle } from '../../src/app/pais/_components/parent-ui'
import { GuardianInvitationAcceptCard } from '../../src/app/pais/responsaveis/convite/guardian-invitation-accept-card'
import { GuardianManagementPanel } from '../../src/app/pais/responsaveis/guardian-management-panel'
import { AuthSplitShell } from '../../src/components/kids/auth-split-shell'

const profile: GuardedProfileSummary = {
  profileId: '44444444-aaaa-4444-8444-444444444444',
  label: 'Lia',
  avatarUrl: null,
  admission: 'ready',
  custodyKind: 'family_account',
  guardian: {
    role: 'principal',
    permissions: ['read_progress', 'communicate', 'organize_activities', 'manage_consents'],
    authorizationVersion: 1,
  },
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
const path = window.location.pathname
createRoot(root).render(
  path === '/convite/responsavel' ? (
    <AuthSplitShell>
      <GuardianInvitationEntry />
    </AuthSplitShell>
  ) : (
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
      <ParentPageTitle
        title={path.endsWith('/convite') ? 'Confira seu convite' : 'Responsáveis'}
        text="Cada criança conserva seu perfil e sua história."
      />
      {path.endsWith('/convite') ? (
        <GuardianInvitationAcceptCard />
      ) : (
        <GuardianManagementPanel profile={profile} userId="22222222-aaaa-4222-8222-222222222222" />
      )}
    </main>
  ),
)

import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ParentPageTitle } from '../../src/app/(app)/minha-familia/_components/parent-ui'
import { GuardianManagementPanel } from '../../src/app/(app)/minha-familia/responsaveis/guardian-management-panel'
import { KidsOriginProvider } from '../../src/components/familia/parents/kids-origin'

const profile: GuardedProfileSummary = {
  profileId: '44444444-aaaa-4444-8444-444444444444',
  label: 'Lia',
  avatarUrl: null,
  admission: 'ready',
  custodyKind: 'family_account',
  guardian: {
    role: 'companion',
    permissions: ['read_progress', 'communicate', 'organize_activities', 'manage_consents'],
    authorizationVersion: 1,
  },
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
function ManagementFixture() {
  const [left, setLeft] = useState(false)
  return left ? (
    <p role="status">Acompanhamento encerrado nesta prova de interface.</p>
  ) : (
    <GuardianManagementPanel
      profile={profile}
      userId="22222222-aaaa-4222-8222-222222222222"
      onDeparted={() => setLeft(true)}
    />
  )
}

// O link do convite abre a entrada do próprio Família (`/convite/responsavel`, #32).
createRoot(root).render(
  <KidsOriginProvider origin={window.location.origin}>
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
      <ParentPageTitle
        title="Responsáveis"
        text="Cada criança conserva seu perfil e sua história."
      />
      <ManagementFixture />
    </main>
  </KidsOriginProvider>,
)

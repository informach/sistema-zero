import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import type { GuardianManagementView } from '@sistemazero/core/family-identity/guardian-management'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ParentPageTitle } from '../../src/app/(app)/minha-familia/_components/parent-ui'
import { GuardianReviewInbox } from '../../src/app/(app)/minha-familia/responsaveis/guardian-review-inbox'
import { GuardianReviewRequest } from '../../src/app/(app)/minha-familia/responsaveis/guardian-review-request'

const userId = '22222222-aaaa-4222-8222-222222222222'
const profile: GuardedProfileSummary = {
  profileId: '44444444-aaaa-4444-8444-444444444444',
  label: 'Lia',
  avatarUrl: null,
  admission: 'ready',
  custodyKind: 'family_account',
  guardian: {
    role: 'companion',
    permissions: ['manage_consents', 'read_progress'],
    authorizationVersion: 1,
  },
}
const guardians: GuardianManagementView['guardians'] = [
  {
    userId: '55555555-aaaa-4555-8555-555555555555',
    label: 'Carlos',
    role: 'principal',
    state: 'active',
    current: true,
    permissions: ['read_progress'],
    authorizationVersion: 1,
  },
]
function ReviewFixture() {
  const [focused, setFocused] = useState<string | null>(null),
    [accepted, setAccepted] = useState(0)
  return (
    <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
      <ParentPageTitle
        title="Responsáveis"
        text="Solicitações de análise e aceite pela própria conta."
      />
      <GuardianReviewInbox
        key={focused ?? 'all'}
        userId={userId}
        initialCaseId={focused}
        onAccepted={() => setAccepted((value) => value + 1)}
      />
      <p data-testid="accepted-count">Reconhecimentos confirmados: {accepted}</p>
      <GuardianReviewRequest
        profile={profile}
        userId={userId}
        guardians={guardians}
        onCreated={(receipt) => setFocused(receipt.caseId)}
      />
    </main>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<ReviewFixture />)

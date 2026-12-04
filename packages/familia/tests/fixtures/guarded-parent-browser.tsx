import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import { ParentDashboardSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import { createRoot } from 'react-dom/client'
import { parentDashboardFixture } from '../../../core/tests/fixtures/parent-dashboard'
import { GuardedChildClient } from '../../src/app/(app)/minha-familia/crianca/[id]/guarded-child-client'
import { FamilyClient } from '../../src/app/(app)/minha-familia/criancas/family-client'
import { childTabOf } from '../../src/app/(app)/minha-familia/parent-routes'
import { ParentsClient } from '../../src/app/(app)/minha-familia/parents-client'

const profileId = '11111111-1111-4111-8111-111111111111'
const profile: GuardedProfileSummary = {
  profileId,
  label: 'Lua',
  avatarUrl: null,
  admission: 'ready',
  custodyKind: 'family_account',
  guardian: { role: 'companion', permissions: ['read_progress'], authorizationVersion: 2 },
}
const view = ParentDashboardSchema.parse({
  ...parentDashboardFixture(profileId),
  counts: { badges: 4, coursesCompleted: 2, coursesInProgress: 1, submissions: 3 },
  week: {
    xpEarned: 30,
    lessonsCompleted: 2,
    quizzesPassed: 1,
    badgesUnlocked: 1,
    submissionsSubmitted: 1,
  },
  skills: {
    week: [{ skill: 'testar', count: 3 }],
    month: [
      { skill: 'testar', count: 7 },
      { skill: 'planejar', count: 2 },
    ],
    highlight: null,
  },
  learningTopics: [
    {
      lessonId: '33333333-3333-4333-8333-333333333333',
      lessonTitle: 'Um caminho para o personagem',
      topics: ['Sequência de comandos', 'Testar uma ideia e ajustar as regras'],
    },
  ],
  limits: { skills: true, topics: false },
})
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente')
const accountId = '22222222-2222-4222-8222-222222222222'
createRoot(root).render(
  window.location.pathname.startsWith('/minha-familia/crianca/') ? (
    <GuardedChildClient
      accountId={accountId}
      parentName="Bia"
      profile={profile}
      initialTab={childTabOf(new URLSearchParams(window.location.search).get('aba'))}
      dashboard={{ kind: 'ok', value: view }}
    />
  ) : window.location.pathname === '/minha-familia/criancas' ? (
    <FamilyClient
      parentName="Bia"
      profiles={[]}
      guardedProfiles={[profile]}
      profileAllowance={{ kind: 'none' }}
      avatarPhotoByProfile={{}}
      access={{}}
    />
  ) : (
    <ParentsClient
      accountId={accountId}
      parentName="Bia"
      initialProfiles={[]}
      guardedProfiles={[profile]}
      profileAllowance={{ kind: 'none' }}
      avatarPhotoByProfile={{}}
    />
  ),
)

import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import { ParentDashboardSchema } from '@sistemazero/core/family-identity/parent-dashboard'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { parentDashboardFixture } from '../../../core/tests/fixtures/parent-dashboard'
import { childTabOf } from '../../src/app/(app)/minha-familia/parent-routes'
import { ParentsClient } from '../../src/app/(app)/minha-familia/parents-client'
import { CriancaPaginaView } from '../../src/components/familia/crianca/crianca-pagina'
import { lido } from '../../src/lib/home-data'
import { paginaDoTheo } from './crianca-pagina'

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
  learningTopics: [],
  limits: { skills: true, topics: false },
})

/**
 * A página da criança de quem acompanha só com `read_progress` (Mesa da família, lote 3): a
 * página chega lida do servidor; aqui ela é montada com a leitura pronta, na aba do endereço.
 */
function paginaDaLua() {
  const aba = childTabOf(new URLSearchParams(window.location.search).get('aba'))
  const pagina = paginaDoTheo({ aba, guarda: { ...profile, profileId } })
  return {
    ...pagina,
    crianca: { ...pagina.crianca, id: profileId, name: 'Lua' },
    semana: pagina.semana ? { ...pagina.semana, painel: lido(view) } : null,
    perfil: pagina.perfil ? { painel: lido(view) } : null,
  }
}

const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente')
const accountId = '22222222-2222-4222-8222-222222222222'
createRoot(root).render(
  <AppRouterContext.Provider value={router as never}>
    <PathnameContext.Provider value={window.location.pathname}>
      <SearchParamsContext.Provider value={new URLSearchParams(window.location.search) as never}>
        {window.location.pathname.startsWith('/minha-familia/crianca/') ? (
          <CriancaPaginaView pagina={paginaDaLua()} />
        ) : (
          <ParentsClient
            accountId={accountId}
            parentName="Bia"
            initialProfiles={[]}
            guardedProfiles={[profile]}
            profileAllowance={{ kind: 'none' }}
            avatarPhotoByProfile={{}}
          />
        )}
      </SearchParamsContext.Provider>
    </PathnameContext.Provider>
  </AppRouterContext.Provider>,
)

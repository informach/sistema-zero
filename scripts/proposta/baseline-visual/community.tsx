// Component catalog of the frozen main, not an institutional feature or an authenticated flow.

import { Button } from '@sistemazero/ui/button'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { AdultGamificationProvider } from '../../src/components/community/gamification-provider'
import { PageBand, PageBody } from '../../src/components/community/page'
import type { SessionUserWithAvatar } from '../../src/lib/types'

const user: SessionUserWithAvatar = {
  id: '22222222-aaaa-4222-8222-222222222222',
  email: 'synthetic@example.invalid',
  firstName: 'Pessoa',
  lastName: 'de exemplo',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
}
const router = {
  back: () => {},
  forward: () => {},
  refresh: () => {},
  push: () => {},
  replace: () => {},
  prefetch: async () => {},
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz do catálogo visual ausente.')
createRoot(root).render(
  <AppRouterContext.Provider value={router}>
    <PathnameContext.Provider value="/cursos">
      <SearchParamsContext.Provider value={new URLSearchParams()}>
        <AdultGamificationProvider initial={null}>
          <CommunityFrame user={user} banner={null}>
            <PageBand
              kicker="Comunidade"
              title="Meus cursos"
              lead="Referência da identidade atual do community. A transformação institucional pertence à fase 2."
            />
            <PageBody>
              <section className="sz-card space-y-4 p-6" aria-labelledby="reference-community">
                <h2 id="reference-community" className="sz-h2">
                  Seu espaço de criação
                </h2>
                <p className="text-muted-foreground">
                  Mostruário do shell e dos componentes reais, com dados sintéticos e sem acesso a
                  contas produtivas.
                </p>
                <Button type="button">Ver cursos</Button>
              </section>
            </PageBody>
          </CommunityFrame>
        </AdultGamificationProvider>
      </SearchParamsContext.Provider>
    </PathnameContext.Provider>
  </AppRouterContext.Provider>,
)

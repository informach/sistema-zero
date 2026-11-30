// Copied only into a disposable checkout of the frozen main by the baseline workflow.

import { Button } from '@sistemazero/ui/button'
import { Info } from 'lucide-react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { AddChildCard, ChildCard } from '../../src/app/pais/_components/child-card'
import { ParentShell } from '../../src/app/pais/_components/parent-shell'
import {
  ParentPageTitle,
  ParentSection,
  StatusChip,
} from '../../src/app/pais/_components/parent-ui'
import { AppSidebar } from '../../src/components/kids/app-sidebar'
import { FocusModeProvider } from '../../src/components/kids/focus-mode'
import { KidsBand } from '../../src/components/kids/kids-band'
import { KidsPageHeader } from '../../src/components/kids/kids-page-header'
import { MainContainer } from '../../src/components/kids/main-container'
import { MobileTabbar, MobileTopbar } from '../../src/components/kids/mobile-nav'
import type { SessionUserWithAvatar } from '../../src/lib/types'

const parents = location.pathname.startsWith('/pais')
const profileId = '44444444-aaaa-4444-8444-444444444444'
const user: SessionUserWithAvatar = {
  id: '22222222-aaaa-4222-8222-222222222222',
  email: 'synthetic@example.invalid',
  firstName: 'Lua',
  lastName: '',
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
const pathname = parents ? `/pais/filhos/${profileId}` : '/jornada'
const root = document.getElementById('root')
if (!root) throw new Error('Raiz do catálogo visual ausente.')
createRoot(root).render(
  <AppRouterContext.Provider value={router}>
    <PathnameContext.Provider value={pathname}>
      <SearchParamsContext.Provider value={new URLSearchParams(location.search)}>
        <FocusModeProvider viewerId={user.id}>
          {parents ? (
            <ParentShell
              active="familia"
              activeChildId={profileId}
              parentName="Responsável de exemplo"
            >
              <ParentPageTitle
                title="Minha família"
                text="Referência visual com dados sintéticos. Nenhuma configuração real é alterada."
              />
              <ParentSection
                title="Crianças da família"
                action={
                  <StatusChip tone="neutral" icon={Info}>
                    Referência
                  </StatusChip>
                }
              >
                <ul className="grid gap-5 lg:grid-cols-2">
                  <ChildCard
                    profile={{
                      id: profileId,
                      name: 'Lua',
                      avatarUrl: null,
                      whatsapp: null,
                      birthDate: null,
                      publicProfileEnabled: false,
                      sortOrder: 0,
                      identityConfirmed: true,
                    }}
                    photoUrl={null}
                    grants={[]}
                    stats={{ state: 'ready', children: [] }}
                  />
                  <AddChildCard note="Mostruário com dados sintéticos; nenhuma criança real será adicionada." />
                </ul>
              </ParentSection>
            </ParentShell>
          ) : (
            <div className="flex min-h-screen">
              <AppSidebar
                user={user}
                gamification={null}
                tools={['studio', 'pinta', 'molda', 'pensa']}
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <MobileTopbar user={user} gamification={null} />
                <MainContainer>
                  <KidsBand tone="creme">
                    <KidsPageHeader
                      eyebrow="Jornada do Criador"
                      title="Seu próximo passo"
                      subtitle="Mostruário dos componentes atuais da main, com conteúdo sintético."
                    />
                    <section
                      className="kids-carta mt-6 space-y-4 p-6"
                      aria-labelledby="reference-project"
                    >
                      <h2 id="reference-project" className="sz-display text-2xl">
                        Continue sua criação
                      </h2>
                      <p className="text-base text-muted-foreground">
                        O projeto, a tarefa e a ajuda conservam a linguagem visual do Kids.
                      </p>
                      <Button type="button">Ver minhas criações</Button>
                    </section>
                  </KidsBand>
                  <KidsBand tone="lilas">
                    <p className="text-muted-foreground">
                      Referência de hierarquia, navegação, superfícies, fontes e ícones. Não
                      representa nova funcionalidade entregue.
                    </p>
                  </KidsBand>
                </MainContainer>
                <MobileTabbar tools={['studio', 'pinta', 'molda', 'pensa']} />
              </div>
            </div>
          )}
        </FocusModeProvider>
      </SearchParamsContext.Provider>
    </PathnameContext.Provider>
  </AppRouterContext.Provider>,
)

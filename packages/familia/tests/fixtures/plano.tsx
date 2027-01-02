import { planTool } from '@sistemazero/core/course-tools'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import StopPlan from '../../src/app/lembrete-do-plano/page'
import { CommunityFrame } from '../../src/components/community/community-frame'
import { LockedGame } from '../../src/components/familia/course-tools/locked-game'
import { ScreenPlan } from '../../src/components/familia/course-tools/plan/screen-plan'

const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const pathname = window.location.pathname
const user = {
  id: MARIANA,
  email: 'mariana@exemplo.com',
  firstName: 'Mariana',
  lastName: 'Lima',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
} as never

function Fixture() {
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={pathname}>
        <SearchParamsContext.Provider value={new URLSearchParams() as never}>
          <CommunityFrame
            user={user}
            banner={null}
            temCrianca
            criancas={[
              { id: THEO, name: 'Theo', band: 'explorador' },
              { id: SOFIA, name: 'Sofia', band: 'construtor' },
            ]}
            nickname="Lua Criadora"
          >
            {window.location.search === '?fechado' ? (
              <LockedGame
                tool={planTool}
                title="Transformando o vilão em aliado"
                slug="curso-teste"
                gate={{
                  open: false,
                  lessonId: 'aula-10',
                  number: 10,
                  remaining: 2,
                  started: true,
                  nextId: 'aula-9',
                  lessonTitle: 'Antes de ir',
                }}
              />
            ) : (
              <ScreenPlan
                viewerId={MARIANA}
                title="Transformando o vilão em aliado"
                slug="curso-teste"
                suggestions={[]}
                outline={Array.from({ length: 10 }, (_, i) => 'aula-' + (i + 1))}
              />
            )}
          </CommunityFrame>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(pathname === '/lembrete-do-plano' ? <StopPlan /> : <Fixture />)

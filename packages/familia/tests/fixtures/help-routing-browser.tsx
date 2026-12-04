import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { ChildrenHelp } from '../../src/app/(app)/minha-familia/recados/children-help'

const router = {
  back() {},
  forward() {},
  refresh() {},
  push() {},
  replace() {},
  prefetch() {},
}

/**
 * P1-14: tela real dos recados do filho na área dos pais do Família (a central de ajuda da criança
 * continua no Kids, `packages/community-kids/tests/fixtures/help-routing-browser.tsx`).
 */
function Fixture() {
  return (
    <AppRouterContext.Provider value={router as never}>
      <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
        <section className="sz-card flex flex-col gap-3 p-6">
          <h1 className="sz-display text-xl">Conversas dos seus filhos com a equipe</h1>
          <ChildrenHelp
            items={[
              { id: '11111111-1111-4111-8111-111111111111', name: 'Lua' },
              { id: '22222222-2222-4222-8222-222222222222', name: 'Teo' },
            ]}
          />
        </section>
      </main>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

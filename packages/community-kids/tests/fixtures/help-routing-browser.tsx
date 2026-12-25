import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { HelpCenter } from '../../src/app/(app)/recados/help-center'

const router = {
  back() {},
  forward() {},
  refresh() {},
  push() {},
  replace() {},
  prefetch() {},
}

/**
 * P1-14: tela real da central de ajuda da criança. Os recados do filho (área dos pais) mudaram para
 * o Família (`packages/familia/tests/fixtures/help-routing-browser.tsx`).
 */
function Fixture() {
  return (
    <AppRouterContext.Provider value={router as never}>
      <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
        <HelpCenter />
      </main>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <PecasDoKids>
    <Fixture />
  </PecasDoKids>,
)

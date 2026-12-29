import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { KidsBand } from '../../src/components/kids/kids-band'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { Recados } from '../../src/components/kids/recados/recados'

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
      <PlatformSupports band="construtor" viewerId="lua" readOnly={false}>
        <main data-sz-pagina className="min-h-dvh bg-background">
          <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
            <Recados recados={[]} proxima={null} viewerId="lua" voz={false} />
          </KidsBand>
        </main>
      </PlatformSupports>
    </AppRouterContext.Provider>
  )
}
document.documentElement.dataset.szFaixaPlataforma = 'construtor'
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <PecasDoKids>
    <Fixture />
  </PecasDoKids>,
)

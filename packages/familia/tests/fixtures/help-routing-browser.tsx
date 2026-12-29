import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import RecadosPage from '../../src/app/(app)/recados/page'
import { ConversaDaCrianca } from '../../src/components/familia/recados/conversa-da-crianca'
import { RecadosView } from '../../src/components/familia/recados/recados-view'
import {
  CRIANCAS,
  conversaDoTheo,
  leituraDosRecados,
  NOITE,
  pedidoGuardado,
  recadosDaPrancha,
  SOFIA,
  THEO,
} from './recados-exemplo'

/**
 * P1-14: os pedidos de ajuda das crianças na tela real dos Recados do Família (Mesa da família,
 * lote 6; antes em `/minha-familia/recados`). A central de ajuda da criança continua no Kids
 * (`packages/community-kids/tests/fixtures/help-routing-browser.tsx`).
 */
const pathname = window.location.pathname
const router = {
  back() {},
  forward() {},
  refresh() {},
  push() {},
  replace() {},
  prefetch() {},
}
const [theo] = CRIANCAS

function Fixture() {
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={pathname}>
        <SearchParamsContext.Provider value={new URLSearchParams() as never}>
          <main className="mx-auto w-full max-w-6xl p-4 sm:p-8">
            <RecadosView
              voce="M"
              leitura={leituraDosRecados({
                itens: [
                  ...recadosDaPrancha(),
                  { kind: 'guardado', childId: SOFIA, pedido: pedidoGuardado() },
                ],
              })}
            >
              {pathname === `/recados/crianca/${THEO}/${NOITE}` && theo ? (
                <ConversaDaCrianca crianca={theo} inicial={conversaDoTheo()} />
              ) : (
                <RecadosPage />
              )}
            </RecadosView>
          </main>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

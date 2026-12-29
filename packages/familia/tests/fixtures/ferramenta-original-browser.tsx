import { CREATOR_CAPABILITIES } from '@sistemazero/core/creator-tools'
import { MoldaClient } from '@sistemazero/member-shell/components/creator/molda-client'
import { PintaClient } from '@sistemazero/member-shell/components/creator/pinta-client'
import { StudioFullClient } from '@sistemazero/member-shell/components/creator/studio-full-client'
import { studioTierFromTools } from '@sistemazero/member-shell/server/studio-unlocks'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { CabecalhoDaFerramenta } from '../../src/components/familia/criar/cabecalho-da-ferramenta'
import { molduraDoEditor } from '../../src/lib/criar'

/**
 * O Pinta, o Molda e o Estúdio do Família (18/12/2026): o cabeçalho do Família por cima da
 * ferramenta ORIGINAL, como as páginas `(app)/{pinta,molda,estudio}` montam. `?ferramenta=`
 * escolhe. Sem conta (`viewerId` nulo): a ferramenta guarda só no navegador.
 */
const ferramenta = new URLSearchParams(window.location.search).get('ferramenta') ?? 'pinta'
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const pathname = `/${ferramenta}`
const tools = {
  band: 'realizador' as const,
  capabilities: [...CREATOR_CAPABILITIES],
  upcoming: [],
  catalog: 'earned' as const,
}

function Ferramenta() {
  if (ferramenta === 'molda')
    return (
      <CabecalhoDaFerramenta frame={molduraDoEditor('molda')}>
        <MoldaClient
          hostBack={false}
          audience="adult"
          viewerId={null}
          band="realizador"
          studioAvailable
        />
      </CabecalhoDaFerramenta>
    )
  if (ferramenta === 'estudio')
    return (
      <CabecalhoDaFerramenta frame={molduraDoEditor('estudio')}>
        <StudioFullClient
          hostBack={false}
          audience="adult"
          viewerId={null}
          tier={studioTierFromTools(tools, ['sz_g2d_create_ship'])}
        />
      </CabecalhoDaFerramenta>
    )
  return (
    <CabecalhoDaFerramenta frame={molduraDoEditor('pinta')}>
      <PintaClient
        hostBack={false}
        audience="adult"
        viewerId={null}
        band="realizador"
        studioAvailable
      />
    </CabecalhoDaFerramenta>
  )
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <AppRouterContext.Provider value={router as never}>
    <PathnameContext.Provider value={pathname}>
      <SearchParamsContext.Provider value={new URLSearchParams() as never}>
        {/* O mesmo regime do `CommunityFrame` nas rotas de tela cheia. */}
        <div
          className="sz-app flex h-dvh flex-col overflow-hidden bg-background"
          data-embedded="true"
        >
          <main className="flex min-h-0 w-full flex-1 overflow-hidden">
            <Ferramenta />
          </main>
        </div>
      </SearchParamsContext.Provider>
    </PathnameContext.Provider>
  </AppRouterContext.Provider>,
)

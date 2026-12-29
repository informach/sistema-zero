import { CREATOR_CAPABILITIES } from '@sistemazero/core/creator-tools'
import { MoldaClient } from '@sistemazero/member-shell/components/creator/molda-client'
import { PintaClient } from '@sistemazero/member-shell/components/creator/pinta-client'
import { StudioFullClient } from '@sistemazero/member-shell/components/creator/studio-full-client'
import { MeuComputador } from '@sistemazero/member-shell/components/simulador/meu-computador'
import { SonoraLivre } from '@sistemazero/member-shell/components/sonora/livre'
import { studioTierFromTools } from '@sistemazero/member-shell/server/studio-unlocks'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { chaveSonora } from '../../../member-shell/src/components/sonora/galeria'
import { criar } from '../../../member-shell/src/components/sonora/motor'
import { CabecalhoDaFerramenta } from '../../src/components/familia/criar/cabecalho-da-ferramenta'
import { molduraDoEditor } from '../../src/lib/criar'

/**
 * As ferramentas do Família por dentro (18/12/2026): o cabeçalho do Família por cima da ferramenta
 * ORIGINAL, como as páginas `(app)/{pinta,molda,estudio,sonora,meu-computador}` montam.
 * `?ferramenta=` escolhe. Sem conta (`viewerId` nulo): a ferramenta guarda só no navegador. O Sonora
 * abre como o de quem não tem o Estúdio: a conta recusa e as músicas ficam no aparelho. Com
 * `&conta=guarda`, como o de quem tem.
 */
const params = new URLSearchParams(window.location.search)
const ferramenta = params.get('ferramenta') ?? 'pinta'
const musica = params.get('musica') ?? undefined
const contaGuarda = params.get('conta') === 'guarda'
const CONTA = '66666666-aaaa-4666-8666-666666666666'
if (ferramenta === 'sonora') {
  const lista = ['Festa na lua', 'Banda da praia', 'Ninar do gato', 'Voo do besouro'].map(
    (nome, i) => ({ ...criar('realizador', nome, true), id: `musica-${i}`, som: (3 + i) % 4 }),
  )
  const nuvem = Object.fromEntries(
    lista.map(({ id }, i) => [
      id,
      {
        revisao: contaGuarda ? 1 : 0,
        pendente: !contaGuarda,
        em: Date.now() - (i + 1) * 86_400_000,
      },
    ]),
  )
  localStorage.setItem(
    chaveSonora(`adult:${CONTA}`, 'realizador'),
    JSON.stringify({ lista, versoes: {}, nuvem }),
  )
}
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
  if (ferramenta === 'sonora' || ferramenta === 'meu-computador')
    return (
      <CabecalhoDaFerramenta frame={molduraDoEditor(ferramenta)}>
        <div data-band="realizador" className="h-full min-h-0 overflow-auto">
          {ferramenta === 'sonora' ? (
            <SonoraLivre
              faixa="realizador"
              musica={musica}
              conta={{ viewerId: CONTA, audience: 'adult', source: 'canonical_subject' as never }}
              semVoltar
            />
          ) : (
            <MeuComputador faixa="realizador" perfil={`adult:${CONTA}`} />
          )}
        </div>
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

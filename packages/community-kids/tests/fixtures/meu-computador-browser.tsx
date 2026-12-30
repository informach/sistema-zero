import type { AgeBand } from '@sistemazero/core/age-bands'
import { Voltar } from '@sistemazero/member-shell/components/kids'
import { MeuComputador } from '@sistemazero/member-shell/components/simulador/meu-computador'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { ApoiosDaPagina } from '../../src/components/kids/moldura/apoios-da-pagina'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { Providers } from '../../src/components/providers'

/** A página do Meu Computador como no app: `?faixa=<faisca|…>`. */
const faixa = (new URLSearchParams(location.search).get('faixa') ?? 'faisca') as AgeBand
const VIEWER = '11111111-1111-4111-8111-111111111111'
const router = {
  bfcacheId: 'meu-computador-qa',
  back() {},
  forward() {},
  refresh() {},
  hmrRefresh() {},
  push() {},
  replace() {},
  prefetch() {},
}
localStorage.clear()

const root = document.getElementById('root')
if (!root) throw Error('Missing visual qualification root')
document.documentElement.dataset.szFaixaPlataforma = faixa
createRoot(root).render(
  <Providers>
    <AppRouterContext.Provider value={router}>
      <PlatformSupports band={faixa} viewerId={VIEWER} readOnly={false}>
        {/* O lugar do menu, do alto e da barra do celular, para a página ter o tamanho do app. */}
        <main
          data-sz-pagina
          data-tela="meu-computador"
          className="flex w-full flex-1 flex-col bg-background pt-(--kids-topo) lg:pt-0 lg:pl-(--fx-menu)"
        >
          <MeuComputador
            faixa={faixa}
            perfil={VIEWER}
            voltar={<Voltar href="/criar" para="Criar" />}
            apoios={<ApoiosDaPagina />}
          />
        </main>
      </PlatformSupports>
    </AppRouterContext.Provider>
  </Providers>,
)

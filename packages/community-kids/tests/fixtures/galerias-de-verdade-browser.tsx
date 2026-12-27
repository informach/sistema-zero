import type { AgeBand } from '@sistemazero/core/age-bands'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { ExploradorHostDaFerramenta } from '@sistemazero/member-shell/components/creator/explorador-host'
import { Zappy } from '@sistemazero/member-shell/components/kids'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { ChamarAdulto } from '../../src/components/kids/moldura/chamar-adulto'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { TELAS_DAS_GALERIAS } from './galerias-de-verdade'

/**
 * As galerias das quatro ferramentas, com a ferramenta inteira por trás:
 * `?faixa=<faisca|…>&tela=<estudio|pinta|…>&cena=<cheia|vazia|…>`.
 * Dados de exemplo; a gravação é a de verdade de cada ferramenta (o armazenamento do navegador).
 */
const params = new URLSearchParams(location.search)
const tela = params.get('tela') ?? 'estudio'
const cena = params.get('cena') ?? 'cheia'
const faixa = (params.get('faixa') ?? 'explorador') as AgeBand
const VIEWER = '11111111-1111-4111-8111-111111111111'
const router = {
  bfcacheId: 'galerias-de-verdade-qa',
  back() {},
  forward() {},
  refresh() {},
  hmrRefresh() {},
  push() {},
  replace() {},
  prefetch() {},
}

const montar = TELAS_DAS_GALERIAS[tela]
if (!montar) throw Error(`Tela desconhecida: ${tela}`)
const conteudo: ReactNode = await montar(cena, faixa)

const root = document.getElementById('root')
if (!root) throw Error('Missing visual qualification root')
// A faixa na raiz, como o menu faz no app: o CSS comum das faixas depende dela.
document.documentElement.dataset.szFaixaPlataforma = faixa

createRoot(root).render(
  <PecasDoKids
    zappy={(pose) => <Zappy pose={pose} />}
    chamarAdulto={(props) => <ChamarAdulto {...props} />}
  >
    <AppRouterContext.Provider value={router}>
      <SearchParamsContext.Provider value={new URLSearchParams()}>
        <PlatformSupports band={faixa} viewerId={VIEWER} readOnly={false}>
          {/* O lugar do menu lateral no computador, para a página ter a largura do app. */}
          <main
            data-sz-pagina
            data-tela={tela}
            className="flex h-dvh flex-col bg-background lg:pl-(--fx-menu)"
          >
            <CreatorPresentationProvider
              value={creatorPedagogicalPresentation(
                tela === 'estudio' ? 'studio' : (tela as 'pinta' | 'molda' | 'pensa'),
                faixa,
              )}
            >
              <ExploradorHostDaFerramenta
                viewerId={VIEWER}
                enabled
                voice={false}
                context="Prova"
                pinta
                mural
              >
                <div className="flex min-h-0 flex-1 flex-col">{conteudo}</div>
              </ExploradorHostDaFerramenta>
            </CreatorPresentationProvider>
          </main>
        </PlatformSupports>
      </SearchParamsContext.Provider>
    </AppRouterContext.Provider>
  </PecasDoKids>,
)

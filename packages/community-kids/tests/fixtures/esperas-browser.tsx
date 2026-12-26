import { AgeBandSchema } from '@sistemazero/core/age-bands'
import {
  EsqueletoDeCriacoes,
  EsqueletoDeLinhas,
} from '@sistemazero/member-shell/components/estados/esqueletos-de-lista'
import {
  EsperaDaFaixa,
  FRASE_DA_ESPERA,
  type MomentoDaEspera,
  RetomarAula,
} from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { EstadosDaFaixaKids } from '../../src/components/kids/moldura/estados-da-faixa-kids'
import { AtividadeNaoAbriu, FerramentaNaoAbriu } from '../../src/components/kids/moldura/nao-abriu'
import { PaginaChegando } from '../../src/components/kids/moldura/pagina-chegando'
import { PlatformSupports } from '../../src/components/kids/platform-supports'

/** As esperas e as falhas das sete faixas, uma por vez: `?band=…&tela=<momento ou uma das de baixo>`. */
const params = new URLSearchParams(location.search)
const band = AgeBandSchema.parse(params.get('band'))
const tela = params.get('tela') ?? 'retomar'
const lugar = params.get('lugar') === 'parte' ? 'parte' : 'tela'
const router = {
  bfcacheId: 'esperas-qa',
  back() {},
  forward() {},
  refresh() {},
  hmrRefresh() {},
  push() {},
  replace() {},
  prefetch() {},
}

const CAMINHOS: Record<string, string> = {
  chegando: '/criar',
  'chegando-dentro': '/quarto',
  'chegando-aula': '/cursos/exemplo/aulas/1',
  'falha-ferramenta': '/pinta',
}

function Tela() {
  if (tela.startsWith('chegando')) return <PaginaChegando />
  if (tela === 'retomar' || tela === 'retomar-falha')
    return (
      <RetomarAula
        estado={tela === 'retomar' ? 'lendo' : 'falhou'}
        aula="O placar sobe e desce"
        conteudos={['video', 'studio', 'conheca', 'pinta', 'quiz', 'rich_text']}
        voltar="/cursos/exemplo"
        tentarDeNovo={() => {}}
      />
    )
  if (tela === 'falha')
    return (
      <AtividadeNaoAbriu
        motivo={null}
        volta={{ href: '/trilhas/t/biblioteca/b', label: 'Voltar ao mapa' }}
        tentarDeNovo={() => {}}
      />
    )
  if (tela === 'falha-ferramenta') return <FerramentaNaoAbriu ferramenta="pinta" />
  if (tela === 'listas')
    return (
      <div className="flex flex-col gap-10 p-6">
        <EsqueletoDeCriacoes />
        <EsqueletoDeLinhas frase="Buscando seus recados" />
        <EsperaDaFaixa ferramenta="confere" lugar="linha" />
      </div>
    )
  if (!(tela in FRASE_DA_ESPERA)) throw Error(`Tela desconhecida: ${tela}`)
  return (
    <EsperaDaFaixa
      ferramenta={tela as MomentoDaEspera}
      lugar={lugar}
      capa={params.has('capa') ? '/ilustra/criar.webp' : null}
    />
  )
}

const root = document.getElementById('root')
if (!root) throw Error('Missing visual qualification root')
createRoot(root).render(
  <PecasDoKids>
    <AppRouterContext.Provider value={router}>
      <PathnameContext.Provider value={CAMINHOS[tela] ?? '/'}>
        <PlatformSupports band={band} viewerId="11111111-1111-4111-8111-111111111111" readOnly>
          <EstadosDaFaixaKids>
            <main data-sz-pagina className="flex min-h-dvh flex-col bg-background">
              <Tela />
            </main>
          </EstadosDaFaixaKids>
        </PlatformSupports>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  </PecasDoKids>,
)

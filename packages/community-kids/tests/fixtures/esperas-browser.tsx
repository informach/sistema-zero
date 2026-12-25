import { AgeBandSchema } from '@sistemazero/core/age-bands'
import {
  EsqueletoDeCriacoes,
  EsqueletoDeLinhas,
} from '@sistemazero/member-shell/components/estados/esqueletos-de-lista'
import {
  FRASE_DA_ESPERA,
  type MomentoDaEspera,
} from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import {
  EsperaDaPlataforma,
  NaoAbriuNaPlataforma,
  RetomarNaPlataforma,
} from '../../src/components/kids/faixa/esperas'
import { PlatformSupports } from '../../src/components/kids/platform-supports'

/** As esperas das sete faixas, sozinhas: `?band=…&tela=<momento|retomar|retomar-falha|falha|listas>`. */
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

function Tela() {
  if (tela === 'retomar' || tela === 'retomar-falha')
    return (
      <RetomarNaPlataforma
        faixa={band}
        estado={tela === 'retomar' ? 'lendo' : 'falhou'}
        aula="O placar sobe e desce"
        partes={band === 'faisca' || band === 'explorador' ? 3 : 6}
        voltar="/cursos/exemplo"
        capa={band === 'visionario' ? '/ilustra/criar.webp' : null}
        tentarDeNovo={() => {}}
      />
    )
  if (tela === 'falha')
    return (
      <NaoAbriuNaPlataforma
        faixa={band}
        titulo="A atividade não abriu."
        detalhe="O que você fez continua guardado."
        tentarDeNovo={() => {}}
      />
    )
  if (tela === 'listas')
    return (
      <div className="flex flex-col gap-10 p-6">
        <EsqueletoDeCriacoes />
        <EsqueletoDeLinhas frase="Buscando seus recados" />
        <EsperaDaPlataforma faixa={band} momento="confere" lugar="linha" />
      </div>
    )
  if (!(tela in FRASE_DA_ESPERA)) throw Error(`Tela desconhecida: ${tela}`)
  return <EsperaDaPlataforma faixa={band} momento={tela as MomentoDaEspera} lugar={lugar} />
}

const root = document.getElementById('root')
if (!root) throw Error('Missing visual qualification root')
createRoot(root).render(
  <PecasDoKids>
    <AppRouterContext.Provider value={router}>
      <PlatformSupports band={band} viewerId="11111111-1111-4111-8111-111111111111" readOnly>
        <main data-sz-pagina className="flex min-h-dvh flex-col bg-background">
          <Tela />
        </main>
      </PlatformSupports>
    </AppRouterContext.Provider>
  </PecasDoKids>,
)

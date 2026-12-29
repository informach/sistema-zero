import { type AgeBand, isAgeBand } from '@sistemazero/core/age-bands'
import {
  ComAjudaAoLado,
  type FerramentaComAjuda,
  useAjudaAoLado,
} from '@sistemazero/member-shell/components/creator/ajuda-ao-lado'
import {
  BarraDoEditor,
  Botao,
  BotaoDePainel,
  LugarDoPainel,
  Voltar,
} from '@sistemazero/member-shell/components/kids'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { ArteDaMissao, PensaMissionPanel } from '@sistemazero/ui/pensa-mission-panel'
import { CircleHelp, Palette } from 'lucide-react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { missionSessionFixture } from '../../../ui/tests/mission-fixture'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { Providers } from '../../src/components/providers'

/**
 * A ajuda e a missão ao lado do trabalho:
 * `?faixa=<faixa>&ferramenta=<estudio|pinta|molda|pensa|sonora>&lugar=nao&missao=<aberta|pronta|fechada>`. A
 * barra, o painel e as frases são os do app; a mesa de trabalho e a lista de assuntos são de mentira.
 */
const params = new URLSearchParams(location.search)
const pedida = params.get('faixa')
const faixa: AgeBand = pedida && isAgeBand(pedida) ? pedida : 'explorador'
const ferramenta = (params.get('ferramenta') ?? 'pinta') as FerramentaComAjuda

const missao = params.get('missao')

function Missao() {
  const [collapsed, setCollapsed] = useState(missao === 'fechada')
  const base = missionSessionFixture()
  const pronta = missao === 'pronta'
  return (
    <PensaMissionPanel
      session={{
        ...base,
        collapsed,
        onCollapsedChange: setCollapsed,
        order: { index: 2, total: 4 },
        project: { ...base.project, name: 'O bosque do dragão' },
        progress: { ...base.progress, status: pronta ? 'completed' : 'in_progress' },
        nextMission: { title: 'Faça a nave voar', destination: 'studio' },
        nextMissionLabel: 'Continuar no Estúdio',
        references: [
          { kind: 'lesson', id: 'a', title: 'Cores e formas', href: '/cursos/x/aulas/y' },
        ],
      }}
    >
      <ul className="kz-lista kz-lista--juntas">
        <ArteDaMissao
          icone={Palette}
          nome="Nave"
          frase={pronta ? 'Desenho escolhido' : 'Uma nave comprida.'}
          escolhida={pronta}
        >
          {pronta ? null : (
            <Botao papel="outro" icone={null} onClick={() => {}}>
              Escolher o desenho aberto
            </Botao>
          )}
        </ArteDaMissao>
      </ul>
    </PensaMissionPanel>
  )
}

function Oficina() {
  const { askHelp, ajuda } = useAjudaAoLado(ferramenta, faixa, true, '00000000-qa')
  return (
    <ComAjudaAoLado ajuda={ajuda}>
      <h1 className="sr-only">Dragão verde</h1>
      <BarraDoEditor
        voltar={<Voltar rotulo="Voltar" onClick={() => {}} />}
        nome="Dragão verde"
        fim={
          <Botao papel="terminar" onClick={() => {}}>
            Pronto!
          </Botao>
        }
      >
        <BotaoDePainel icone={CircleHelp} aberto={ajuda.aberta} onClick={askHelp?.onNavigate}>
          {askHelp?.label}
        </BotaoDePainel>
      </BarraDoEditor>
      <div className="flex min-h-0 flex-1">
        <div className="grid min-w-0 flex-1 place-items-center bg-muted">
          <img src="/ilustra/explorador/d-dragao.svg" alt="" className="w-1/2 max-w-sm" />
        </div>
        {params.get('lugar') === 'nao' ? null : <LugarDoPainel />}
      </div>
      {missao ? <Missao /> : null}
    </ComAjudaAoLado>
  )
}

const router = {
  bfcacheId: 'ajuda-qa',
  back() {},
  forward() {},
  refresh() {},
  hmrRefresh() {},
  push() {},
  replace() {},
  prefetch() {},
}
const root = document.getElementById('root')
if (!root) throw Error('Missing visual qualification root')
document.documentElement.dataset.szFaixaPlataforma = faixa

createRoot(root).render(
  <Providers>
    <AppRouterContext.Provider value={router}>
      <PlatformSupports
        band={faixa}
        viewerId="00000000-0000-4000-8000-0000000000aa"
        readOnly={false}
      >
        <main data-tela={ferramenta} className="flex h-dvh flex-col overflow-hidden bg-background">
          <CreatorPresentationProvider value={{ band: faixa } as never}>
            <Oficina />
          </CreatorPresentationProvider>
        </main>
      </PlatformSupports>
    </AppRouterContext.Provider>
  </Providers>,
)

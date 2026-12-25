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
import { CircleHelp } from 'lucide-react'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { Providers } from '../../src/components/providers'

/**
 * A ajuda ao lado do trabalho: `?faixa=<faixa>&ferramenta=<estudio|pinta|molda|pensa>&lugar=nao`. A
 * barra, o painel e as frases são os do app; a mesa de trabalho e a lista de assuntos são de mentira.
 */
const params = new URLSearchParams(location.search)
const pedida = params.get('faixa')
const faixa: AgeBand = pedida && isAgeBand(pedida) ? pedida : 'explorador'
const ferramenta = (params.get('ferramenta') ?? 'pinta') as FerramentaComAjuda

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
          <Oficina />
        </main>
      </PlatformSupports>
    </AppRouterContext.Provider>
  </Providers>,
)

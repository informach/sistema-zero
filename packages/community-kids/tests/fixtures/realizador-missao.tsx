import type { SimConfig } from '@sistemazero/core/activity-games/simulador'
import MesaVirtual from '@sistemazero/member-shell/components/simulador'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MolduraDaMissao } from '../../../member-shell/src/components/simulador/na-aula'
import type { JogadaDoComputador } from '../../../member-shell/src/components/simulador/registro'
import { PlatformSupports } from '../../src/components/kids/platform-supports'
import { Providers } from '../../src/components/providers'

const config = (window as Window & typeof globalThis & { missao: SimConfig }).missao
const router = {
  bfcacheId: 'realizador-qa',
  back() {},
  forward() {},
  refresh() {},
  hmrRefresh() {},
  push() {},
  replace() {},
  prefetch() {},
}
function Tentativa() {
  const [play, jogar] = useState<JogadaDoComputador>({
    mechanic: 'simulador',
    id: config.id,
    steps: [],
  })
  const [recado, dizer] = useState('')
  const mesa = (
    <MesaVirtual
      config={config}
      play={play}
      disabled={false}
      marks={new Set()}
      onPlay={jogar}
      onSay={(texto) => dizer(texto ?? '')}
    />
  )
  return (
    <main data-sz-pagina style={{ height: '92vh' }}>
      {location.search === '?aula' ? (
        <MolduraDaMissao faixa="realizador">{mesa}</MolduraDaMissao>
      ) : (
        mesa
      )}
      <output hidden data-jogada>
        {JSON.stringify(play.steps)}
      </output>
      <output hidden data-recado>
        {recado}
      </output>
    </main>
  )
}
document.documentElement.dataset.szFaixaPlataforma = 'realizador'
const root = document.getElementById('root')
if (!root) throw Error('Falta a raiz')
createRoot(root).render(
  <Providers>
    <AppRouterContext.Provider value={router}>
      <PlatformSupports
        band="realizador"
        viewerId="11111111-1111-4111-8111-111111111111"
        readOnly={false}
      >
        <Tentativa />
      </PlatformSupports>
    </AppRouterContext.Provider>
  </Providers>,
)

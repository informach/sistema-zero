import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { SpaceViewClient } from '../../src/components/familia/community/space-view-client'

const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }

/**
 * Um espaço da Comunidade em `/comunidade/[slug]` (o `SpaceViewClient`, com canais, tópicos e a
 * conversa ao lado) e a grade fechada do Mural (`?mural=1`). O fórum dos adultos é a própria
 * Comunidade desde a Mesa da família, lote 5 (`tests/mesa-comunidade-browser.mjs`).
 */
function Fixture() {
  const params = new URLSearchParams(window.location.search)
  return (
    <AppRouterContext.Provider value={router as never}>
      <SpaceViewClient
        showcase={params.has('mural')}
        slug={params.get('slug') ?? 'clube-dos-criadores-adulto'}
        viewerId="22222222-aaaa-4222-8222-222222222222"
        initialChannel={params.get('canal')}
      />
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

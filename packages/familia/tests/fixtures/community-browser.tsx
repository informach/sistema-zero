import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { SpaceViewClient } from '../../src/components/familia/community/space-view-client'

const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }

/** 1.8: a Comunidade do Família, o fórum dos adultos como a própria página. */
function Fixture() {
  const params = new URLSearchParams(window.location.search)
  return (
    <AppRouterContext.Provider value={router as never}>
      <SpaceViewClient
        showcase={params.has('mural')}
        slug={params.get('slug') ?? 'clube-dos-criadores-adulto'}
        viewerId="22222222-aaaa-4222-8222-222222222222"
        initialChannel={params.get('canal')}
        embedded={{
          title: 'Comunidade',
          lead: 'Troque experiências com famílias que vivem desafios parecidos com os seus.',
        }}
      />
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

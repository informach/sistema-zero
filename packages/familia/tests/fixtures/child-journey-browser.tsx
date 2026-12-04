import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { ChildJourney } from '../../src/components/familia/criar/child-journey'
import { JourneySwitch } from '../../src/components/familia/criar/journey-switch'

const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const THEO = '44444444-aaaa-4444-8444-444444444444'
const LIA = '55555555-aaaa-4555-8555-555555555555'

/** 1.8: "Acompanhar Theo" em Criar jogos (o acompanhamento vem da API da prova). */
function Fixture() {
  const id = new URLSearchParams(window.location.search).get('acompanhar')
  const kids = [
    { id: THEO, name: 'Theo' },
    { id: LIA, name: 'Lia' },
  ]
  const following = kids.find((kid) => kid.id === id) ?? null
  return (
    <AppRouterContext.Provider value={router as never}>
      <main className="sz-page flex flex-col gap-8 pt-8 pb-16">
        <JourneySwitch kids={kids} current={following?.id ?? null} />
        {following ? <ChildJourney key={following.id} child={following} /> : <p>Minha Jornada</p>}
      </main>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { ChildLaterNotice } from '../../src/components/familia/home/child-later-notice'
import { ChildWeekSection } from '../../src/components/familia/home/child-week'

const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }

/** 1.8: as peças do Início do Família ("A semana do filho" e o aviso de quem deixou para depois). */
function Fixture() {
  return (
    <AppRouterContext.Provider value={router as never}>
      <main className="sz-page flex flex-col gap-10 pt-8 pb-16">
        <ChildWeekSection
          profiles={[
            { id: '44444444-aaaa-4444-8444-444444444444', name: 'Theo', photoUrl: null },
            { id: '55555555-aaaa-4555-8555-555555555555', name: 'Lia', photoUrl: null },
          ]}
        />
        <ChildLaterNotice />
      </main>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

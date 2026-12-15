import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { ChildWeekSection } from '../../src/components/familia/home/child-week'

const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }

/** As peças do Início do Família com filhos ("A semana do filho"). */
function Fixture() {
  return (
    <AppRouterContext.Provider value={router as never}>
      <main className="sz-page flex flex-col gap-10 pt-8 pb-16">
        <ChildWeekSection
          profiles={[
            { id: '44444444-aaaa-4444-8444-444444444444', name: 'Theo', photoUrl: null },
            {
              id: '55555555-aaaa-4555-8555-555555555555',
              name: 'Lia Oliveira dos Santos',
              photoUrl: null,
            },
          ]}
        />
      </main>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

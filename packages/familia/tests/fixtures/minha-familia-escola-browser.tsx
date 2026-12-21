import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import {
  PathnameContext,
  SearchParamsContext,
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { ChildCard } from '../../src/app/(app)/minha-familia/_components/child-card'
import { childPlaceOf, childTabOf } from '../../src/app/(app)/minha-familia/parent-routes'
import { CriancaPaginaView } from '../../src/components/familia/crianca/crianca-pagina'
import type { CriancaPagina } from '../../src/lib/crianca-data'
import { lido } from '../../src/lib/home-data'
import { paginaDoTheo } from './crianca-pagina'
import { school, schoolSeat, THEO } from './school-family-data.mjs'

/**
 * F4: as peças reais de Minha família com a escola. O cartão do filho com o selo da escola e a
 * página da criança (Mesa da família, lote 3) com a leitura pronta: na Semana, o filtro "Em casa |
 * Na escola"; em Limites e aparelhos, os tablets da escola e o Zappy travado pela regra da escola.
 */
const search = new URLSearchParams(window.location.search)
function pagina(): CriancaPagina {
  const base = paginaDoTheo({
    aba: childTabOf(search.get('aba')),
    escola: school as never,
    onde: childPlaceOf(search.get('aba'), search.get('onde')),
  })
  const limites = base.limites
  if (limites?.controles?.state === 'ok')
    return {
      ...base,
      limites: {
        ...limites,
        controles: lido({ ...limites.controles.value, school: schoolSeat as never }),
      },
    }
  return base
}

const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
function Fixture() {
  return (
    <AppRouterContext.Provider value={router as never}>
      <PathnameContext.Provider value={window.location.pathname}>
        <SearchParamsContext.Provider value={search as never}>
          <main className="grid gap-8 py-8 xl:grid-cols-[22rem_minmax(0,1fr)]">
            <ul className="m-0 list-none px-4 xl:pl-8">
              <ChildCard
                profile={{
                  id: THEO,
                  name: 'Theo',
                  avatarUrl: null,
                  whatsapp: null,
                  birthDate: '2016-03-14',
                  publicProfileEnabled: false,
                  identityConfirmed: true,
                  sortOrder: 0,
                }}
                photoUrl={null}
                grants={[]}
                stats={{ state: 'ready', children: [] }}
                school={school.enrollments[0] as never}
              />
            </ul>
            <div className="min-w-0">
              <CriancaPaginaView pagina={pagina()} />
            </div>
          </main>
        </SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

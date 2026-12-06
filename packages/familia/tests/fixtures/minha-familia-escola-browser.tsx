import { createRoot } from 'react-dom/client'
import { ChildCard } from '../../src/app/(app)/minha-familia/_components/child-card'
import { ChildLimits } from '../../src/app/(app)/minha-familia/_components/child-limits'
import { SchoolProgressFilter } from '../../src/components/familia/school/school-progress-filter'
import { SchoolTabletsRow } from '../../src/components/familia/school/school-tablets-row'
import { school, THEO } from './school-family-data.mjs'

/**
 * F4: as peças reais de Minha família com a escola. O cartão do filho com o selo da escola, o filtro
 * Em casa e Na escola do Progresso, os tablets da escola em Aparelhos e o Zappy travado pela regra
 * da escola em Limites.
 */
function Fixture() {
  return (
    <main className="sz-page grid gap-8 py-8 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <ul className="m-0 list-none p-0">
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
      <div className="flex min-w-0 flex-col gap-8">
        <section aria-label="Progresso">
          <SchoolProgressFilter name="Theo" onOpenSchool={() => {}}>
            <div className="sz-card p-5">Habilidades de Theo neste mês</div>
          </SchoolProgressFilter>
        </section>
        <section aria-label="Aparelhos">
          <SchoolTabletsRow name="Theo" />
        </section>
        <section aria-label="Limites">
          <ChildLimits profileId={THEO} name="Theo" />
        </section>
      </div>
    </main>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

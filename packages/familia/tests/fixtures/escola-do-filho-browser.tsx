import { createRoot } from 'react-dom/client'
import { ChildSchoolPanel } from '../../src/components/familia/school/child-school-panel'
import { school, THEO } from './school-family-data.mjs'

/** F5: a aba Escola da página do filho (o painel real; a casca da página é a da área dos pais). */
function Fixture() {
  return (
    <main className="sz-page flex flex-col gap-6 py-8">
      <nav aria-label="Partes do Theo" className="flex flex-wrap gap-2">
        {['Progresso', 'Escola', 'Aparelhos', 'Limites', 'No jogo', 'Perfil'].map((tab) => (
          <span
            key={tab}
            className={
              tab === 'Escola'
                ? 'rounded-full bg-primary px-5 py-2 font-bold text-primary-foreground text-sm'
                : 'rounded-full bg-card px-5 py-2 font-bold text-sm'
            }
          >
            {tab}
          </span>
        ))}
      </nav>
      <ChildSchoolPanel profileId={THEO} name="Theo" school={school as never} />
    </main>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

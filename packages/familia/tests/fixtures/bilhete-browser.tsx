import { createRoot } from 'react-dom/client'
import { PublicTopBar } from '../../src/components/community/public-top-bar'
import { BilheteFlow } from '../../src/components/familia/school/bilhete-flow'
import { BilheteWho } from '../../src/components/familia/school/bilhete-top'
import { SOFIA, THEO } from './school-family-data.mjs'

/** F1 a F3: a página do bilhete como o `app/bilhete/page.tsx` monta (a moldura e o fluxo reais). */
function Fixture() {
  return (
    <div className="min-h-dvh bg-background">
      <PublicTopBar href="/">
        <BilheteWho name="Mariana Costa" />
      </PublicTopBar>
      <main className="sz-page py-8 md:py-10">
        <BilheteFlow
          parentName="Mariana Costa"
          profiles={[
            { id: THEO, name: 'Theo', nickname: 'Raio Azul', age: 10, birthDate: '2016-03-14' },
            { id: SOFIA, name: 'Sofia', nickname: 'Estrela Rosa', age: 9, birthDate: '2017-05-01' },
          ]}
        />
      </main>
    </div>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

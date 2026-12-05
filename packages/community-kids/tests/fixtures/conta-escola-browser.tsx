import { createRoot } from 'react-dom/client'
import { ChildrenAccess } from '../../src/app/pais/conta/_components/children-access'
import { IfSomethingChanges } from '../../src/app/pais/conta/_components/if-something-changes'
import { options } from './family-plan-options'

/**
 * Lote F, tela F6 do canvas: "De onde vem o acesso de cada filho" e "Se algo mudar" na Conta dos pais
 * (ainda no Kids, `/pais/conta`), com a fonte Escola por filho. Os componentes reais.
 */
function Fixture() {
  const view = options()
  return (
    <main className="mx-auto grid max-w-6xl gap-6 p-4 sm:p-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <ChildrenAccess
        view={view}
        items={[
          { id: 'theo', name: 'Theo', school: true },
          { id: 'sofia', name: 'Sofia', school: false },
        ]}
        maxProfiles={2}
      />
      <IfSomethingChanges view={view} childNames={['Theo', 'Sofia']} withSchool />
    </main>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

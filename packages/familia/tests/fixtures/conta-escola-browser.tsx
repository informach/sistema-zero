import { createRoot } from 'react-dom/client'
import { PageBand, PageBody } from '../../src/components/community/page'
import {
  ChildrenSchoolAccess,
  SchoolIfSomethingChanges,
} from '../../src/components/familia/school/children-school-access'
import { SOFIA, THEO } from './school-family-data.mjs'

/**
 * D1 (F6 do canvas): a fonte Escola em Conta › Compras, com as peças reais da página. O Theo tem a
 * vaga da escola lida no Members; a Sofia não tem. O plano da família está ativo. A leitura das vagas
 * é do servidor da página: o navegador não pede nada.
 */
function Fixture() {
  return (
    <>
      <PageBand
        back={{ href: '/conta', label: 'Meu perfil' }}
        title="Compras e assinatura"
        lead="O que você comprou, como pagou e a sua assinatura."
      />
      <PageBody className="gap-10">
        <ChildrenSchoolAccess
          view={{
            children: [
              { id: THEO, name: 'Theo', school: true },
              { id: SOFIA, name: 'Sofia', school: false },
            ],
            familyPlan: 'active',
          }}
        />
        <SchoolIfSomethingChanges familyPlan="active" />
      </PageBody>
    </>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

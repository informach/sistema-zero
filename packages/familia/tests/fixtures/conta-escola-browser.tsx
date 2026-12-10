import { createRoot } from 'react-dom/client'
import { PageBand, PageBody } from '../../src/components/community/page'
import {
  ChildrenSchoolAccess,
  SchoolIfSomethingChanges,
} from '../../src/components/familia/school/children-school-access'
import type { ChildrenSchoolAccessView } from '../../src/lib/child-school-seat'
import { LIA, SOFIA, THEO } from './school-family-data.mjs'

/**
 * D1 (F6 do canvas): a fonte Escola em Conta › Compras, com as peças reais da tela. O Theo tem a vaga
 * da escola lida no Members; a Sofia não tem; a Lia é acompanhada sem a permissão das vagas da
 * família (sem o link). O plano é pago pela própria família. A leitura das vagas no servidor (a
 * composição com o shell e o Suspense da página) é provada no `compras-escola.fixture.tsx`, não aqui.
 */
const view: ChildrenSchoolAccessView = {
  children: [
    { id: THEO, name: 'Theo', school: true, seesFamilySeats: true },
    { id: SOFIA, name: 'Sofia', school: false, seesFamilySeats: true },
    { id: LIA, name: 'Lia', school: true, seesFamilySeats: false },
  ],
  selfPaidPlan: true,
}

function Fixture() {
  return (
    <>
      <PageBand
        back={{ href: '/conta', label: 'Meu perfil' }}
        title="Compras e assinatura"
        lead="O que você comprou, como pagou e a sua assinatura."
      />
      <PageBody className="gap-10">
        <ChildrenSchoolAccess view={view} />
        <SchoolIfSomethingChanges view={view} />
      </PageBody>
    </>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

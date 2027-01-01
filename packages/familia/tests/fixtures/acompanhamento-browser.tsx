import { createRoot } from 'react-dom/client'
import { PageBody } from '../../src/components/community/page'
import { CabecalhoAprender } from '../../src/components/familia/aprender/cabecalho-aprender'
import { Acompanhamento } from '../../src/components/familia/learn/libraries/acompanhamento/painel'
import { VisaoBibliotecas } from '../../src/components/familia/learn/libraries/visao-bibliotecas'

const kids = [
  { id: '11111111-aaaa-4111-8111-111111111111', name: 'Lipe' },
  { id: '22222222-aaaa-4222-8222-222222222222', name: 'Lia' },
]
const child =
  kids.find((k) => k.id === new URLSearchParams(location.search).get('crianca')) ?? kids[0]
const root = document.getElementById('root')
if (root && child)
  createRoot(root).render(
    <>
      <CabecalhoAprender
        atual="bibliotecas"
        titulo="Bibliotecas de atividades"
        lead="Veja as habilidades praticadas no Kids e descubra como continuar em casa."
      />
      <PageBody>
        <div className="flex min-w-0 flex-col gap-5">
          <VisaoBibliotecas id={child.id} acompanhar />
          <Acompanhamento
            child={child}
            kids={kids}
            viewerId="99999999-aaaa-4999-8999-999999999999"
          />
        </div>
      </PageBody>
    </>,
  )

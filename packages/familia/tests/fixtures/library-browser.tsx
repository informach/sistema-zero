import { createRoot } from 'react-dom/client'
import { PageBand, PageBody } from '../../src/components/community/page'
import { LearnTabs } from '../../src/components/familia/learn/learn-tabs'
import { LibrariesClient } from '../../src/components/familia/learn/libraries/libraries-client'

const root = document.getElementById('root')
if (!root) throw new Error('Missing fixture root')
const child = { id: '11111111-aaaa-4111-8111-111111111111', name: 'Theo' }
createRoot(root).render(
  <>
    <PageBand
      title="Aprender"
      lead="Atividades em que a criança constrói parte de um jogo antes de jogar."
    >
      <LearnTabs current="bibliotecas" />
    </PageBand>
    <PageBody>
      <LibrariesClient
        viewerId="99999999-aaaa-4999-8999-999999999999"
        kids={[child, { id: '22222222-aaaa-4222-8222-222222222222', name: 'Lia' }]}
        child={child}
      />
    </PageBody>
  </>,
)

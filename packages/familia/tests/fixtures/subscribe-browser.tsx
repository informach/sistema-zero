import { createRoot } from 'react-dom/client'
import { PageBand, PageBody } from '../../src/components/community/page'
import { FamilySubscribeSetup } from '../../src/components/familia/account/subscribe/family-setup'
import { SubscribeClient } from '../../src/components/familia/account/subscribe/subscribe-client'
import { EMPTY_PAYER } from '../../src/lib/family-subscribe'
import { viewerId } from './family-subscribe'

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <>
    <PageBand
      title="Assinar o pacote da família"
      lead="Um pacote só, para os adultos e as crianças da casa."
    />
    <PageBody>
      <FamilySubscribeSetup viewerId={viewerId}>
        <SubscribeClient
          viewerId={viewerId}
          initialPlan="anual"
          initialOrderId={null}
          initialPayer={EMPTY_PAYER}
        />
      </FamilySubscribeSetup>
    </PageBody>
  </>,
)

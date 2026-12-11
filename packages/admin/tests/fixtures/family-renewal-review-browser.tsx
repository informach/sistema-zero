import { createRoot } from 'react-dom/client'
import { FamilyRenewalReviewClient } from '../../src/app/admin/pagamentos/mensalidade-familia/renewal-review-client'

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente')
createRoot(root).render(
  <main className="mx-auto max-w-6xl p-4 md:p-10">
    <FamilyRenewalReviewClient
      documentSessionId="33333333-aaaa-4333-8333-333333333333"
      canRetry={new URLSearchParams(location.search).get('role') !== 'staff'}
    />
  </main>,
)

import { createRoot } from 'react-dom/client'
import { GuardianReviewClient } from '../../src/app/admin/responsabilidades/guardian-review-client'

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <main className="mx-auto max-w-6xl p-4 md:p-10">
    <GuardianReviewClient documentSessionId="33333333-aaaa-4333-8333-333333333333" />
  </main>,
)

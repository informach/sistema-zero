import { createRoot } from 'react-dom/client'
import { FamilyRenewalSection } from '../../src/components/familia/account/family-renewal-section'

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-8">
    <h1 className="sz-h2">Compras e assinatura</h1>
    <FamilyRenewalSection viewerId="22222222-aaaa-4222-8222-222222222222" />
  </main>,
)

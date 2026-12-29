import { createRoot } from 'react-dom/client'
import { GuardianPoliciesClient } from '../../src/app/admin/responsabilidade-inicial/guardian-policies-client'
import { PlatformProvider } from '../../src/components/admin/platform-provider'
import { setPlatform } from '../../src/components/admin/platform-store'

setPlatform('kids')
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <PlatformProvider initialPlatform="kids">
    <main className="mx-auto max-w-7xl p-4 md:p-10">
      <div className="mb-6 flex gap-3">
        <button type="button" onClick={() => setPlatform('kids')}>
          Selecionar Kids
        </button>
        <button type="button" onClick={() => setPlatform('adult')}>
          Selecionar Adultos
        </button>
      </div>
      <GuardianPoliciesClient operatorId="22222222-2222-4222-8222-222222222222" />
    </main>
  </PlatformProvider>,
)

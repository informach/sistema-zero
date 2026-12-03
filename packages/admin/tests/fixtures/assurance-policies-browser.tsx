import { createRoot } from 'react-dom/client'
import { AgeAssessmentEntry } from '../../src/app/admin/verificacao-de-idade/age-assessment-entry'
import { AssurancePoliciesClient } from '../../src/app/admin/verificacao-de-idade/assurance-policies-client'
import { PlatformProvider, usePlatform } from '../../src/components/admin/platform-provider'
import { setPlatform } from '../../src/components/admin/platform-store'

function ManualCase() {
  const audience = usePlatform()
  return audience === 'kids' ? (
    <div className="mt-6 flex justify-end">
      <AgeAssessmentEntry
        operatorId="22222222-2222-4222-8222-222222222222"
        subject={{ kind: 'profile', profileId: '99999999-9999-4999-8999-999999999999' }}
      />
    </div>
  ) : null
}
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
      <ManualCase />
      <AssurancePoliciesClient operatorId="22222222-2222-4222-8222-222222222222" />
    </main>
  </PlatformProvider>,
)

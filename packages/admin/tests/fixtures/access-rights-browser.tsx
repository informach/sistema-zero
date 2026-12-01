import { createRoot } from 'react-dom/client'
import { AccessRightsClient } from '../../src/app/admin/membros/direitos/access-rights-client'
import { PlatformProvider } from '../../src/components/admin/platform-provider'
import { setPlatform } from '../../src/components/admin/platform-store'

setPlatform('kids')
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <PlatformProvider initialPlatform="kids">
    <main className="mx-auto max-w-7xl p-4 md:p-10">
      <AccessRightsClient canWrite />
    </main>
  </PlatformProvider>,
)

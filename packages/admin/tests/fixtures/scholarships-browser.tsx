import { createRoot } from 'react-dom/client'
import { ScholarshipsClient } from '../../src/app/admin/bolsas/scholarships-client'
import { PlatformProvider } from '../../src/components/admin/platform-provider'
import { setPlatform } from '../../src/components/admin/platform-store'

/** Pessoa da administração que abre a tela na prova (o servidor da prova conhece o mesmo id). */
export const FIXTURE_ADMIN_ID = 'a0000000-0000-4000-8000-000000000001'

setPlatform('kids')
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <PlatformProvider initialPlatform="kids">
    <main className="mx-auto max-w-7xl p-4 md:p-10">
      <ScholarshipsClient isAdmin userId={FIXTURE_ADMIN_ID} />
    </main>
  </PlatformProvider>,
)

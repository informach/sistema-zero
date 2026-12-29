import { createRoot } from 'react-dom/client'
import { ActivityLibrariesClient } from '../../src/app/admin/bibliotecas/activity-libraries-client'

/** Pessoa da administração que abre a tela na prova (o servidor da prova conhece o mesmo id). */
export const FIXTURE_ADMIN_ID = 'a0000000-0000-4000-8000-000000000001'

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <main className="mx-auto max-w-7xl p-4 md:p-10">
    <ActivityLibrariesClient canWrite userId={FIXTURE_ADMIN_ID} />
  </main>,
)

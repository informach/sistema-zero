import { createRoot } from 'react-dom/client'
import { Toaster } from 'sonner'
import { AiProvidersClient } from '../../src/app/admin/ia-fornecedores/providers-client'
import { SessionRoleProvider } from '../../src/components/admin/session-role'

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
const role = new URLSearchParams(location.search).get('papel') ?? 'admin'
createRoot(root).render(
  <SessionRoleProvider role={role}>
    <main className="mx-auto max-w-7xl p-4 md:p-10">
      <AiProvidersClient />
    </main>
    <Toaster />
  </SessionRoleProvider>,
)

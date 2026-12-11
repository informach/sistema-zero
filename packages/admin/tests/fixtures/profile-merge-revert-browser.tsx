import { createRoot } from 'react-dom/client'
import { ProfileMergeRevertClient } from '../../src/app/admin/juncoes/profile-merge-revert-client'

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <main className="p-4 md:p-10">
    <ProfileMergeRevertClient documentSessionId="33333333-aaaa-4333-8333-333333333333" />
  </main>,
)

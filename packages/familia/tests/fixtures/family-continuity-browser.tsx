import { createRoot } from 'react-dom/client'
import { ContinuityClaim } from '../../src/components/familia/continuity/continuity-claim'
import { ContinuityEntry } from '../../src/components/familia/continuity/continuity-entry'

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <main className="mx-auto max-w-3xl p-4 sm:p-8">
    {location.pathname === '/continuidade' ? (
      <ContinuityEntry />
    ) : (
      <ContinuityClaim userId="11111111-aaaa-4111-8111-111111111111" />
    )}
  </main>,
)

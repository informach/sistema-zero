import { createRoot } from 'react-dom/client'
import {
  LearnerRemovalCard,
  PendingRemovals,
} from '../../src/app/(app)/minha-familia/_components/learner-removal'

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-8">
    {new URLSearchParams(location.search).has('queue') ? (
      <PendingRemovals />
    ) : (
      <LearnerRemovalCard profileId="44444444-aaaa-4444-8444-444444444444" name="Lua" />
    )}
  </main>,
)

import { createRoot } from 'react-dom/client'
import { ProfileMergeCard } from '../../src/components/familia/school/profile-merge-card'

const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <main className="mx-auto max-w-3xl p-4 sm:p-8">
    <ProfileMergeCard
      profileId={
        new URLSearchParams(location.search).has('source')
          ? '44444444-aaaa-4444-8444-444444444444'
          : '55555555-aaaa-4555-8555-555555555555'
      }
      confirmNext="/minha-familia"
    />
  </main>,
)

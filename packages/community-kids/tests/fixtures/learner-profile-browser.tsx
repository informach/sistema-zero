import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { ProfileClient } from '../../src/app/(app)/perfil/profile-client'

const router = {
  bfcacheId: 'learner-profile-qa',
  back() {},
  forward() {},
  push() {},
  replace() {},
  prefetch() {},
  refresh() {
    document.documentElement.dataset.refreshed = 'true'
  },
}
function Fixture() {
  return (
    <AppRouterContext.Provider value={router}>
      <main className="mx-auto max-w-3xl p-5 sm:p-8">
        <ProfileClient
          profile={{
            id: '11111111-1111-4111-8111-111111111111',
            name: 'Fada Azul',
            whatsapp: null,
          }}
          ranking={null}
          avatarPhotoUrl={null}
        />
      </main>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <PecasDoKids>
    <Fixture />
  </PecasDoKids>,
)

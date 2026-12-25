import { PecasDoKids } from '@sistemazero/ui/kids'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { MudarNome } from '../../src/components/kids/espaco/mudar-nome'
import { PlatformSupports } from '../../src/components/kids/platform-supports'

const EU = '11111111-1111-4111-8111-111111111111'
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
      <PlatformSupports band="construtor" viewerId={EU} readOnly={false}>
        <main className="mx-auto max-w-3xl p-5 sm:p-8">
          <MudarNome profileId={EU} foto={null} voz={false} />
        </main>
      </PlatformSupports>
    </AppRouterContext.Provider>
  )
}
document.documentElement.dataset.szFaixaPlataforma = 'construtor'
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <PecasDoKids>
    <Fixture />
  </PecasDoKids>,
)

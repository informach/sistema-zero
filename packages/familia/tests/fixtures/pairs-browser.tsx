import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { PairsClient } from '../../src/app/(app)/minha-familia/duplas/pairs-client'

const router = {
  back() {},
  forward() {},
  refresh() {},
  push() {},
  replace() {},
  prefetch() {},
}

/** P1-11: a dupla real da área dos pais no Família (o player da atividade continua no Kids). */
function Fixture() {
  return (
    <AppRouterContext.Provider value={router as never}>
      <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
        <PairsClient
          viewerId="87000000-0000-4000-8000-000000000001"
          kids={[
            { id: '11111111-1111-4111-8111-111111111111', name: 'Lua' },
            { id: '22222222-2222-4222-8222-222222222222', name: 'Teo' },
          ]}
        />
      </main>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

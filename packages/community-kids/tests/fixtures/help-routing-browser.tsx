import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { HelpCenter } from '../../src/app/(app)/recados/help-center'
import { ChildrenHelp } from '../../src/app/pais/ajuda/children-help'

const router = {
  back() {},
  forward() {},
  refresh() {},
  push() {},
  replace() {},
  prefetch() {},
}

/** P1-14: telas reais da central de ajuda da criança e dos recados do filho (área dos pais). */
function Fixture() {
  const [area, setArea] = useState<'crianca' | 'pais'>('crianca')
  return (
    <AppRouterContext.Provider value={router as never}>
      <main className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
        <div className="flex flex-wrap gap-3">
          <button type="button" className="underline" onClick={() => setArea('crianca')}>
            Área da criança
          </button>
          <button type="button" className="underline" onClick={() => setArea('pais')}>
            Área dos pais
          </button>
        </div>
        {area === 'crianca' ? (
          <HelpCenter />
        ) : (
          <section className="kids-carta flex flex-col gap-3 p-6">
            <h1 className="sz-display text-xl">Conversas dos seus filhos com a equipe</h1>
            <ChildrenHelp
              items={[
                { id: '11111111-1111-4111-8111-111111111111', name: 'Lua' },
                { id: '22222222-2222-4222-8222-222222222222', name: 'Teo' },
              ]}
            />
          </section>
        )}
      </main>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { LearnerProfileForm } from '../../src/app/(app)/perfil/learner-profile-form'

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
  const [open, setOpen] = useState(false)
  return (
    <AppRouterContext.Provider value={router}>
      <main className="mx-auto max-w-3xl p-5 sm:p-8">
        <section className="kids-marca rounded-[1.75rem] p-5">
          <h1 className="sz-display text-3xl">Meu perfil</h1>
          <p className="kids-marca-suave mt-2">Seu espaço de criador.</p>
          <Button type="button" onClick={() => setOpen(true)} className="mt-5">
            Editar perfil
          </Button>
        </section>
        <Dialog open={open} onClose={() => setOpen(false)} title="Editar perfil">
          <LearnerProfileForm
            profileId="11111111-1111-4111-8111-111111111111"
            onDone={() => setOpen(false)}
          />
        </Dialog>
      </main>
    </AppRouterContext.Provider>
  )
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(<Fixture />)

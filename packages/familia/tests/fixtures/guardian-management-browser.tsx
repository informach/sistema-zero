import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { AdultosDaCasa } from '../../src/components/familia/minha-familia/adultos-da-casa'

/**
 * Adultos da casa (Mesa da família, lote 3, prancha Responsaveis) com o componente real: a lista
 * das crianças (`/api/familia/guardians`), a grade de cada adulto e o convite. O link do convite
 * abre a entrada do próprio Família (`/convite/responsavel`, #32).
 */
const router = { back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} }
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <AppRouterContext.Provider value={router as never}>
    <AdultosDaCasa
      userId="22222222-aaaa-4222-8222-222222222222"
      initialProfileId={new URLSearchParams(window.location.search).get('perfil')}
    />
  </AppRouterContext.Provider>,
)

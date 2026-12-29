import { SonoraLivre } from '@sistemazero/member-shell/components/sonora'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { createRoot } from 'react-dom/client'

createRoot(document.getElementById('root')!).render(
  <PecasDoKids>
    <div data-band="realizador" style={{ height: '100vh' }}>
      <SonoraLivre faixa="realizador" perfil="qa" />
    </div>
  </PecasDoKids>,
)

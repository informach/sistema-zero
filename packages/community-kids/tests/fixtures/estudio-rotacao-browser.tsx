import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { createRoot } from 'react-dom/client'
import {
  cenaVivaStarterAssets,
  cenaVivaStarterIR,
} from '../../../studio/src/official-extensions/cena-viva/starter'
import { buildProjectFromIR } from '../../../studio/src/projects/projectFromIR'
import { StudioEditor } from '../../../studio/src/studio/StudioEditor'

const projeto = buildProjectFromIR('Zappy na praia', cenaVivaStarterIR('2d'), {
  assets: cenaVivaStarterAssets('2d'),
})
document.documentElement.dataset.szFaixaPlataforma = 'faisca'
const root = document.getElementById('root')
if (!root) throw Error('Faltou a raiz do Estúdio')
createRoot(root).render(
  <PecasDoKids>
    <main data-band="faisca" className="h-dvh">
      <StudioEditor
        initialProject={projeto}
        theme="light"
        features={{ faisca: true }}
        persistence="none"
        level="iniciante-2d"
        pedagogicalPresentation={creatorPedagogicalPresentation('studio', 'faisca')}
      />
    </main>
  </PecasDoKids>,
)

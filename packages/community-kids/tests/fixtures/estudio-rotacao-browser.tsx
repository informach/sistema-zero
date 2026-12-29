import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { createRoot } from 'react-dom/client'
import { useCreatorPresentationState } from '../../../member-shell/src/components/creator/use-creator-presentation-state'
import {
  cenaVivaStarterAssets,
  cenaVivaStarterIR,
} from '../../../studio/src/official-extensions/cena-viva/starter'
import { buildProjectFromIR } from '../../../studio/src/projects/projectFromIR'
import { StudioEditor } from '../../../studio/src/studio/StudioEditor'
import { StudioLesson } from '../../../studio/src/studio/StudioLesson'

const projeto = buildProjectFromIR('Zappy na praia', cenaVivaStarterIR('2d'), {
  assets: cenaVivaStarterAssets('2d'),
})
document.documentElement.dataset.szFaixaPlataforma = 'faisca'
const root = document.getElementById('root')
if (!root) throw Error('Faltou a raiz do Estúdio')
function MesaNaAula() {
  const { presentation, controls } = useCreatorPresentationState({
    tool: 'studio',
    band: 'faisca',
    viewerId: '66666666-6666-4666-8666-666666666666',
  })
  return (
    <main data-band="faisca" className="kz-estudio-na-aula">
      <StudioLesson
        initialProject={projeto}
        theme="light"
        features={{ faisca: true, extensions: false, blockWords: true }}
        level="iniciante-2d"
        pedagogicalPresentation={presentation}
        presentationControls={controls}
      />
    </main>
  )
}

createRoot(root).render(
  <PecasDoKids>
    {location.search === '?aula' ? (
      <MesaNaAula />
    ) : (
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
    )}
  </PecasDoKids>,
)

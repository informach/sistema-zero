/** A parte de uma aula da Cena Viva no player de verdade. Quem serve é o `serve.ts` desta pasta. */
import { AgeBandSchema } from '@sistemazero/core/age-bands'
import '../../../tests/e2e/fixtures/edisvg-process.js'
import { FocusModeProvider } from '@sistemazero/member-shell/components/creator/focus-mode'
import { createRoot } from 'react-dom/client'
import { LessonParityPreview } from '../../../../member-shell/tests/browser/lesson-parity-context'
import { course } from '../../../../member-shell/tests/browser/lesson-parity-data'
import { LessonPlayer } from '../../../src/app/(app)/cursos/[slug]/aulas/[lessonId]/lesson-player-client'
import { KidsLessonCopy } from '../../../src/components/kids/kids-lesson-copy'
import { LessonCompletionRefreshProvider } from '../../../src/components/kids/lesson-completion-refresh'
import { EstadosDaFaixaKids } from '../../../src/components/kids/moldura/estados-da-faixa-kids'
import { Providers } from '../../../src/components/providers'

const PERFIL = '11111111-1111-4111-8111-111111111111'
const aula = await (await fetch(`/aula.json${location.search}`)).json()
// `?faixa=construtor` mostra a mesma parte na roupa de outra faixa.
const faixa = AgeBandSchema.catch('explorador').parse(
  new URLSearchParams(location.search).get('faixa'),
)
const cenaViva = faixa === 'faisca' || faixa === 'explorador' ? faixa : undefined
document.documentElement.dataset.band = faixa
const raiz = document.getElementById('root')
if (!raiz) throw new Error('Sem raiz')
createRoot(raiz).render(
  <Providers>
    <LessonParityPreview>
      <EstadosDaFaixaKids>
        <FocusModeProvider viewerId={PERFIL}>
          <LessonCompletionRefreshProvider>
            <KidsLessonCopy>
              <main className="kids-aula w-full px-4 pt-6 pb-40 md:px-8 md:pt-8 md:pb-32">
                <LessonPlayer
                  course={{ ...course, title: aula.title }}
                  lesson={aula}
                  lessonDraftsEnabled={
                    new URLSearchParams(location.search).get('parte') === 'desenhar'
                  }
                  nextLessonHref={null}
                  viewerWatermark={null}
                  viewerId={PERFIL}
                  ratingViewer={{ name: 'Raio Azul', age: null, avatarUrl: null }}
                  shareUrl={null}
                  creatorBand={faixa}
                  cenaViva={cenaViva}
                  moedas={12}
                  voiceInput
                />
              </main>
            </KidsLessonCopy>
          </LessonCompletionRefreshProvider>
        </FocusModeProvider>
      </EstadosDaFaixaKids>
    </LessonParityPreview>
  </Providers>,
)

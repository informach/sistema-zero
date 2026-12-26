import { PecasDoKids } from '@sistemazero/ui/kids'
import '../e2e/fixtures/edisvg-process.js'
import { FocusModeProvider } from '@sistemazero/member-shell/components/creator/focus-mode'
import { createRoot } from 'react-dom/client'
import { LessonParityPreview } from '../../../member-shell/tests/browser/lesson-parity-context'
import { course } from '../../../member-shell/tests/browser/lesson-parity-data'
import { LessonPlayer } from '../../src/app/(app)/cursos/[slug]/aulas/[lessonId]/lesson-player-client'
import { LessonCompletionRefreshProvider } from '../../src/components/kids/lesson-completion-refresh'
import {
  COURSE_SLUG,
  HOME_LESSON,
  HOME_LESSON_CANONICAL,
  PERFIL,
} from './school-origin-lesson-data.mjs'

/**
 * C3b (Sistema Zero Escola): a aula EM CASA do perfil que a família assumiu da escola, com o player
 * real do Kids e um bloco do Pinta. A leitura da aula diz `lessonDraftSource: 'canonical'` (o
 * servidor decide) e o rascunho vai ao BFF do escritor canônico (`/api/aulas/...`), o mesmo do
 * tablet; desde a revisão do C3b, o envio do desenho vai ao BFF de casa do objeto canônico.
 * Transporte controlado (`tests/escola-casa-browser.mjs`): NÃO é aceite do Auth, da borda nem do
 * SQL (provas próprias). A aula mora em `school-origin-lesson-data.mjs`, a mesma que o BFF falso
 * devolve na releitura que o player faz ao montar.
 * Galeria da aula em casa (09/12/2026): `?fonte=canonical_subject` só escolhe qual leitura esta
 * página simula (a fonte global em `canonical`, com `creationSource` na leitura da aula).
 */
export { AULA, BLOCO_PINTA, PERFIL } from './school-origin-lesson-data.mjs'

// A releitura do player vai a `/api/members/courses/<slug do curso>/lessons/<aula>`: o curso da
// página e o da aula compartilhada precisam ser o mesmo.
if (course.slug !== COURSE_SLUG) throw Error('O curso da página não é o da aula de casa.')
const lesson =
  new URLSearchParams(location.search).get('fonte') === 'canonical_subject'
    ? HOME_LESSON_CANONICAL
    : HOME_LESSON

const node = document.getElementById('root')
if (!node) throw Error('Raiz da prova ausente.')
createRoot(node).render(
  <PecasDoKids>
    <LessonParityPreview>
      <FocusModeProvider viewerId={PERFIL}>
        <LessonCompletionRefreshProvider>
          <main className="kids-aula w-full px-4 pt-6 pb-40 md:px-8 md:pt-8 md:pb-32">
            <LessonPlayer
              course={course}
              lesson={lesson}
              nextLessonHref={null}
              viewerWatermark={null}
              viewerId={PERFIL}
              ratingViewer={{ name: 'Raio Azul', age: null, avatarUrl: null }}
              shareUrl={null}
              lessonDraftsEnabled
            />
          </main>
        </LessonCompletionRefreshProvider>
      </FocusModeProvider>
    </LessonParityPreview>
  </PecasDoKids>,
)

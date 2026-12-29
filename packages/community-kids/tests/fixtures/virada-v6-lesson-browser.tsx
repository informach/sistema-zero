import { PecasDoKids } from '@sistemazero/ui/kids'
import '../e2e/fixtures/edisvg-process.js'
import { FocusModeProvider } from '@sistemazero/member-shell/components/creator/focus-mode'
import { createRoot } from 'react-dom/client'
import { LessonParityPreview } from '../../../member-shell/tests/browser/lesson-parity-context'
import { course } from '../../../member-shell/tests/browser/lesson-parity-data'
import { LessonPlayer } from '../../src/app/(app)/cursos/[slug]/aulas/[lessonId]/lesson-player-client'
import { LessonCompletionRefreshProvider } from '../../src/components/kids/lesson-completion-refresh'
import { COURSE_SLUG, HOME_LESSON, PERFIL } from './school-origin-lesson-data.mjs'

/**
 * Virada, lote V6: a aula da criança da FAMÍLIA com o player real do Kids e um bloco do Pinta. A
 * fonte vem da leitura da aula (`?fonte=` só escolhe qual leitura esta página simula): sem o campo
 * (`legacy`), `canonical_subject` ou `migrating`. Transporte controlado
 * (`tests/virada-v6-aula-browser.mjs`): NÃO é aceite do Auth, da borda nem do SQL.
 */
if (course.slug !== COURSE_SLUG) throw Error('O curso da página não é o da aula.')
const fonte = new URLSearchParams(location.search).get('fonte')
const { lessonDraftSource: _school, ...family } = HOME_LESSON
const lesson =
  fonte === 'canonical_subject' || fonte === 'migrating'
    ? { ...family, lessonDraftSource: fonte }
    : family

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
              lesson={lesson as typeof HOME_LESSON}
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

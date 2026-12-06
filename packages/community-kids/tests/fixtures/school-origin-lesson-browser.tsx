import '../e2e/fixtures/edisvg-process.js'
import { FocusModeProvider } from '@sistemazero/member-shell/components/creator/focus-mode'
import { createRoot } from 'react-dom/client'
import { LessonParityPreview } from '../../../member-shell/tests/browser/lesson-parity-context'
import { course } from '../../../member-shell/tests/browser/lesson-parity-data'
import { LessonPlayer } from '../../src/app/(app)/cursos/[slug]/aulas/[lessonId]/lesson-player-client'
import { LessonCompletionRefreshProvider } from '../../src/components/kids/lesson-completion-refresh'
import type { LessonDetailView } from '../../src/lib/types'

/**
 * C3b (Sistema Zero Escola): a aula EM CASA do perfil que a família assumiu da escola, com o player
 * real do Kids e um bloco do Pinta. A leitura da aula diz `lessonDraftSource: 'canonical'` (o
 * servidor decide) e o rascunho vai ao BFF do escritor canônico (`/api/aulas/...`), o mesmo do
 * tablet; desde a revisão do C3b, o envio do desenho vai ao BFF de casa do objeto canônico.
 * Transporte controlado (`tests/escola-casa-browser.mjs`): NÃO é aceite do Auth, da borda nem do
 * SQL (provas próprias).
 */
export const AULA = 'c3c3c3c3-c3c3-4c3c-8c3c-c3c3c3c3c3c3'
export const BLOCO_PINTA = 'c4c4c4c4-c4c4-4c4c-8c4c-c4c4c4c4c4c4'
export const PERFIL = '22222222-cccc-4222-8222-222222222222'

const lesson = {
  id: AULA,
  slug: AULA,
  title: 'O farol em casa',
  courseSlug: course.slug,
  moduleId: 'modulo',
  estimatedMinutes: 20,
  completed: false,
  positionSeconds: null,
  attachments: [],
  lessonDraftSource: 'canonical',
  blocks: [
    {
      id: 'texto',
      kind: 'rich_text',
      sortOrder: 0,
      content: { kind: 'rich_text', markdown: 'Desenhe a luz do farol do seu jeito.' },
    },
    {
      id: BLOCO_PINTA,
      kind: 'pinta',
      sortOrder: 1,
      blockRevision: 'p'.repeat(32),
      content: { kind: 'pinta', initialAsset: null, purpose: 'submission' },
    },
  ],
} as unknown as LessonDetailView

const node = document.getElementById('root')
if (!node) throw Error('Raiz da prova ausente.')
createRoot(node).render(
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
  </LessonParityPreview>,
)

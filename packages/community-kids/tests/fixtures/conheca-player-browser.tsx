import { AgeBandSchema } from '@sistemazero/core/age-bands'
import { ConhecaBlockView } from '@sistemazero/member-shell/components/conheca/conheca-block'
import {
  type LearningExecutionAdapter,
  LearningExecutionProvider,
} from '@sistemazero/member-shell/components/learning-execution-context'
import { LessonPlayerProvider } from '@sistemazero/member-shell/components/lesson-player-context'
import { LessonSections } from '@sistemazero/member-shell/components/lesson-sections'
import type { LessonDetailView } from '@sistemazero/member-shell/lib/types'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { KidsLessonCopy } from '../../src/components/kids/kids-lesson-copy'
import { MainContainer } from '../../src/components/kids/main-container'

const band = AgeBandSchema.parse(new URLSearchParams(location.search).get('band'))
document.documentElement.dataset.band = band
const content = { kind: 'conheca', tema: 'botoes' } as const
const lesson: LessonDetailView = {
  id: 'conheca-player',
  slug: 'aula',
  courseSlug: 'curso',
  moduleId: 'modulo',
  title: 'Conhecendo os controles da aula',
  completed: false,
  positionSeconds: null,
  estimatedMinutes: null,
  attachments: [],
  blocks: [{ id: 'conheca', kind: 'conheca', sortOrder: 0, content, blockRevision: 'r1' }],
  sections: [
    {
      id: 'first',
      title: 'Conhecer os botões',
      externalTool: null,
      blockIds: ['conheca'],
      workspaceBlockId: null,
    },
    {
      id: 'second',
      title: 'Continuar aprendendo',
      externalTool: null,
      blockIds: [],
      workspaceBlockId: null,
    },
  ],
}
const execution: LearningExecutionAdapter = {
  context: 'recorded',
  viewerId: '11111111-1111-4111-8111-111111111111',
  scopeId: lesson.id,
  progress: [],
  saveProgress: async (blockId, input) => {
    const result = {
      blockId,
      revision: input.revision,
      answers: input.answers,
      hintsUsed: input.hintsUsed,
      positionSeconds: input.positionSeconds,
      attemptsCount: 0,
      result: null,
      updatedAt: new Date().toISOString(),
    }
    window.dispatchEvent(new CustomEvent('qa:conheca-saved', { detail: result }))
    return result
  },
  attempt: async () => {
    throw new Error('O passeio não avalia atividade.')
  },
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <PecasDoKids>
    <LessonPlayerProvider
      value={{
        lessonId: lesson.id,
        courseSlug: lesson.courseSlug,
        viewerId: '11111111-1111-4111-8111-111111111111',
        viewerWatermark: null,
        initialPositionSeconds: null,
        creatorBand: band,
      }}
    >
      <KidsLessonCopy>
        <LearningExecutionProvider value={execution}>
          <PathnameContext.Provider value="/cursos/curso/aulas/aula">
            <MainContainer>
              <LessonSections
                lesson={lesson}
                immersive
                kids
                renderBlocks={(blocks) =>
                  blocks.map((block) => (
                    <ConhecaBlockView key={block.id} block={block} content={content} />
                  ))
                }
                completionAction={
                  <button type="button" disabled>
                    Concluir aula
                  </button>
                }
              />
            </MainContainer>
          </PathnameContext.Provider>
        </LearningExecutionProvider>
      </KidsLessonCopy>
    </LessonPlayerProvider>
  </PecasDoKids>,
)

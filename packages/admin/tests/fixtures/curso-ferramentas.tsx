import { defaultTitle } from '@sistemazero/core/course-tools'
import type { InteractiveBlock } from '@sistemazero/core/learning'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ReviewTools, ToolsTab } from '../../src/components/editor/course-tools'
import { LearningBuilder } from '../../src/components/editor/learning-builder'
import type { CourseTreeView } from '../../src/lib/types'

const course = {
  id: 'curso',
  version: 3,
  slug: 'teste',
  title: 'Curso de teste',
  status: 'draft',
  courseTools: { title: defaultTitle, enabled: ['jogo'], release: { jogo: 'habilidade' } },
  sequentialLock: true,
  modules: [
    {
      lessons: [
        { id: 'mapa', title: 'A tela é mesmo a vilã?', isPublished: true },
        { id: 'habilidade', title: 'O que meu filho precisa desenvolver?', isPublished: true },
      ],
    },
  ],
} as unknown as CourseTreeView
function TestCourse() {
  const [value, set] = useState<InteractiveBlock>({
    kind: 'interactive',
    title: 'Mapa de interesses do meu filho',
    required: true,
    hints: [],
    instructions: 'Escolha os assuntos.',
    activity: { type: 'html', html: '<main>Mapa</main>' },

    collects: ['assunto'],
  })
  return (
    <main className="max-w-6xl mx-auto p-6">
      {location.search === '?atividade' ? (
        <>
          <LearningBuilder value={value} onChange={set} />
          <ReviewTools
            courseId={course.id}
            id="mapa"
            doc={{ blocks: [{ id: 'bloco', content: value }] } as never}
          />
        </>
      ) : (
        <ToolsTab
          course={course}
          canWrite={location.search !== '?leitura'}
          reload={async () => {}}
        />
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<TestCourse />)

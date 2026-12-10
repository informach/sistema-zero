import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { createRoot } from 'react-dom/client'
import { EscolaLessonPlayer } from '../../src/components/course/escola-lesson-player'
import { EscolaFrame } from '../../src/components/escola-frame'
import { EscolaSidebarView } from '../../src/components/escola-sidebar-view'
import { AULA_3, course, lesson } from './aula-data'

// A4: a aula no Escola com a moldura real (a barra da aula no lugar do menu, o tema das aulas) e o
// player com as peças de aula do member-shell. O BFF é falso (`aula-browser.mjs`).
const pathname = `/formacao/cursos/${course.slug}/aulas/${lesson.id}`
const router = {
  back() {},
  forward() {},
  refresh() {
    const w = window as unknown as { __escolaRefreshes?: number }
    w.__escolaRefreshes = (w.__escolaRefreshes ?? 0) + 1
  },
  push(href: string) {
    window.location.assign(href)
  },
  replace(href: string) {
    window.location.replace(href)
  },
  prefetch() {},
}
const root = document.getElementById('root')
if (!root) throw new Error('Raiz da prova ausente.')
createRoot(root).render(
  <AppRouterContext.Provider value={router as never}>
    <PathnameContext.Provider value={pathname}>
      <EscolaFrame
        personName="Paula"
        sidebar={
          <EscolaSidebarView
            staffRole="professor"
            pathname={pathname}
            personName="Paula"
            unit={null}
          />
        }
      >
        <EscolaLessonPlayer
          course={course}
          lesson={lesson}
          courseHref={`/formacao/cursos/${course.slug}`}
          nextLessonHref={`/formacao/cursos/${course.slug}/aulas/${AULA_3}`}
          viewerWatermark="paula@escola.test"
          viewerId="conta-da-paula"
          viewerName="Paula Ribeiro"
          lessonDraftsEnabled={false}
          previewShellUrl={null}
        />
      </EscolaFrame>
    </PathnameContext.Provider>
  </AppRouterContext.Provider>,
)

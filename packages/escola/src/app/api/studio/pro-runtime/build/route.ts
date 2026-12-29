import { createLessonProRuntimeBuild } from '@sistemazero/member-shell/routes/lesson-pro-runtime'
import { shell } from '@/server/shell-context'

// A4: o Pro da aula, como no Família (a matrícula e a leitura da aula autorizam; no Escola, pela
// licença do professor). O Estúdio livre (dependências e build livre) não existe no Escola.
export const runtime = 'nodejs'
export const POST = createLessonProRuntimeBuild({
  audience: 'adult',
  getLesson: shell.members.getLesson,
  openLessonStudio: shell.members.openLessonStudio,
  getSession: shell.session.getSession,
})

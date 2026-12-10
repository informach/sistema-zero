import type { CourseMilestonesView } from '@/lib/types'

/**
 * A publicação pendente do curso: a régua única do aviso "publique o projeto no Mural" (a seção
 * `#publicar` do detalhe do curso e a comemoração da última aula).
 *
 * Lote FC1 (07/12/2026): sem a posição na Jornada, a régua vale igual para todos os cursos. Pede
 * a publicação o curso que TEM o projeto do Mural (`showcaseLessonId`, a aula publicada com a
 * atividade de publicação) e que a criança concluiu sem publicar. Curso sem projeto do Mural
 * nunca pede: cobrar seria inventar uma dívida que não existe. Devolve a aula do projeto (para
 * onde o aviso leva) ou `null` quando nada é pedido.
 *
 * ⚠️ Os marcos vêm do LEDGER (members), não do progresso: progresso regride quando a autora
 * publica uma aula nova, o marco não. Sem marcos (`milestones` ausente), nada é pedido.
 */
export function coursePublicationLesson(course: {
  milestones?: CourseMilestonesView
  showcaseLessonId?: string | null
}): string | null {
  return course.milestones?.completed === true &&
    course.milestones.showcased === false &&
    course.showcaseLessonId
    ? course.showcaseLessonId
    : null
}

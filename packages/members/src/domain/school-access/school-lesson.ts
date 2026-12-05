import type { LessonWithContent } from '../course/course'

/**
 * Sistema Zero Escola, lote E6: a aula da Jornada no tablet da escola, sem conta. As tabelas das
 * partes, dos quizzes, das entregas e da navegação guardam a conta que criou o perfil
 * (`account_id`, `creator_account_snapshot_id`); o perfil provisório da escola não tem conta. Por
 * isso, no tablet, só a conclusão e a posição do vídeo são gravadas (as duas tabelas são chaveadas
 * pelo perfil e pelo tipo do sujeito).
 *
 * A aula "travada" no tablet é a que pede alguma coisa que só a conta guarda: um bloco de quiz,
 * Estúdio, Pinta, Molda, certificado ou "em breve", ou uma parte com critério de conclusão (vídeo
 * assistido, arquivo baixado, objetivo do projeto, ação na plataforma ou entrega em dia). Ela abre
 * para ler e ver o vídeo, mas a conclusão é recusada (409 `SCHOOL_LESSON_GATED`): concluir sem o
 * critério seria inventar o que a criança não fez.
 */
const GATED_BLOCK_KINDS = new Set([
  'quiz',
  'studio',
  'pinta',
  'molda',
  'certificate',
  'coming_soon',
])

type GateSection = {
  completion?: {
    blockIds: readonly string[]
    materialItems?: readonly unknown[]
    projectChecks?: readonly unknown[]
    platformAction?: unknown
    submissionUpToDate?: unknown
  }
}

export function schoolLessonGated(
  lesson: Pick<LessonWithContent, 'blocks'>,
  sections: readonly GateSection[],
): boolean {
  if (lesson.blocks.some((block) => GATED_BLOCK_KINDS.has(block.content.kind))) return true
  return sections.some((section) => {
    const completion = section.completion
    if (!completion) return false
    return (
      completion.blockIds.length > 0 ||
      (completion.materialItems?.length ?? 0) > 0 ||
      (completion.projectChecks?.length ?? 0) > 0 ||
      completion.platformAction !== undefined ||
      completion.submissionUpToDate !== undefined
    )
  })
}

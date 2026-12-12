import type { LessonRequirement, LessonRequirementReason } from '@sistemazero/core/learning'

/**
 * O recado do rodapé quando "Concluir aula" ainda está travado, em TEXTO e na voz da criança: vira
 * um item da faixa "o que falta para seguir" (`LessonSectionStatus`), só quando a parte não tem
 * itens próprios (aula legada, equipe). Sem recado o rodapé ficava vazio e o clique dava 409 sem
 * dizer por quê (foi o que aconteceu com o bloco de Molda, 29/11/2026).
 */
export function kidsLessonCompletionMessage(
  requirements: readonly LessonRequirement[],
  { completed, nextLessonLocked }: { completed: boolean; nextLessonLocked: boolean },
): string | null {
  if (completed) return null
  const missing = (reason: LessonRequirementReason) =>
    requirements.some((r) => !r.complete && r.reason === reason)
  if (missing('LEARNING_GATE_INCOMPLETE') || missing('SECTION_GATE_INCOMPLETE'))
    return 'Termine as experiências desta aula para concluir'
  if (missing('PINTA_GATE_NOT_SUBMITTED')) return 'Envie o seu desenho para concluir a aula'
  if (missing('PENSA_GATE_NOT_SUBMITTED'))
    return 'Envie o seu quadro de ideias para concluir a aula'
  if (missing('MOLDA_GATE_NOT_SUBMITTED')) return 'Envie o seu modelo 3D para concluir a aula'
  if (missing('LESSON_COMING_SOON'))
    return `Essa aula ainda está sendo preparada${nextLessonLocked ? '. Quando ela ficar pronta, você termina e as próximas abrem' : ''}`
  if (missing('QUIZ_GATE_NOT_PASSED')) return 'Passe no quiz da aula para concluir'
  if (missing('STUDIO_GATE_NOT_SUBMITTED')) return 'Envie o seu projeto para concluir a aula'
  return null
}

import {
  type LessonSection,
  pintaLessonDeliveryForOwner,
  requiredProjectChecks,
} from '@sistemazero/core/learning'
import { studioProjectContinuityIssue } from '@sistemazero/core/studio/project-continuity'
import type { LessonBlockContent, StudioBlock } from '../course/lesson-block'
import { ValidationError } from '../shared/errors'

export function assertLessonDrawingOwner(
  project: unknown,
  owner: { userId: string; blockId: string },
) {
  if (
    project &&
    typeof project === 'object' &&
    'kind' in project &&
    project.kind === 'pinta-lesson-delivery' &&
    !pintaLessonDeliveryForOwner(project, owner)
  )
    throw new ValidationError(
      'A cópia completa do desenho não corresponde ao perfil e à aula de origem. A entrega foi mantida.',
    )
}

export function isCenaVivaExperiment(content: StudioBlock) {
  const project = content.initialProject
  return (
    content.purpose === 'experiment' &&
    !content.gallery &&
    !content.showcase?.enabled &&
    content.level === 'iniciante-2d' &&
    content.allowedModes?.length === 1 &&
    content.allowedModes[0] === 'blocks' &&
    content.allowLevelReveal === false &&
    !!project &&
    typeof project === 'object' &&
    'installedExtensions' in project &&
    Array.isArray(project.installedExtensions) &&
    project.installedExtensions.some((extension) => extension?.id === 'cena-viva')
  )
}

export function studioCheckpointIssues(
  sections: readonly LessonSection[],
  blocks: readonly { id: string; content: LessonBlockContent }[],
) {
  return blocks.flatMap(({ id, content }) =>
    content.kind === 'studio' &&
    content.purpose === 'experiment' &&
    content.chain?.trim() &&
    !studioCheckpointSection(sections, id)
      ? [
          {
            blockId: id,
            message:
              'Para continuar o projeto na próxima aula, inclua uma verificação obrigatória na última parte que usa este Estúdio.',
          },
        ]
      : [],
  )
}

// A parte que contém o próprio editor fecha a montagem da aula. Uma conferência de
// aquecimento ou um objetivo opcional não pode substituir o projeto dessa etapa.
export function studioCheckpointSection(sections: readonly LessonSection[], blockId: string) {
  const section = sections.filter((s) => s.workspaceBlockId === blockId).at(-1)
  return section?.blockIds.includes(blockId) &&
    requiredProjectChecks(section.completion?.projectChecks).length
    ? section
    : null
}

/** A origem é conferida pelo leitor; continuidade nunca converte um projeto nem muda o ambiente. */
export function lessonCarryoverProject(input: {
  kind: 'studio' | 'pinta'
  project: unknown
  hasSubmission: boolean
  owner: { userId: string; blockId: string }
  initialProject: unknown
}) {
  if (
    input.kind === 'studio' &&
    input.hasSubmission &&
    studioProjectContinuityIssue(input.project, input.initialProject)
  )
    throw new ValidationError(
      'O projeto anterior e esta aula usam ambientes diferentes. O trabalho anterior foi preservado; peça à equipe para conferir a configuração.',
    )
  if (input.kind === 'pinta') assertLessonDrawingOwner(input.project, input.owner)
  return input.project ?? null
}

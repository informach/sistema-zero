import { pintaLessonDeliveryForOwner } from '@sistemazero/core/learning'
import { studioProjectContinuityIssue } from '@sistemazero/core/studio/project-continuity'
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

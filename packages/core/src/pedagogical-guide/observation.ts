import type { PedagogicalObservation } from '../pedagogical-observations'
import { draftGuidePlanning } from '../pedagogical-planning'
import { saoPauloDayKey } from '../time'
import { validateGuidePlanningReference } from './planning'
export function validatePedagogicalObservation(
  observation: PedagogicalObservation,
  at: Date,
): string | null {
  const problem = validateGuidePlanningReference({
    ...draftGuidePlanning(observation),
    objectiveRefs: [observation.objectiveRef],
  })
  if (problem) return problem
  const date = new Date(`${observation.observedOn}T12:00:00Z`)
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== observation.observedOn ||
    observation.observedOn > saoPauloDayKey(at)
  )
    return 'Informe o dia real da observação, sem usar uma data futura.'
  return null
}

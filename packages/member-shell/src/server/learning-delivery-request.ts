import {
  type LearningDeliveryActor,
  learningDeliveryAccountActor,
} from '@sistemazero/core/learning-identity'
import {
  type LearningProfileSelection,
  learningProfileSelectionFromRequest,
} from '../lib/learning-profile-selection'
export type LearningDeliveryDenied = {
  state: 'denied'
  status: number
  code: string
  message: string
}

export function learningDeliveryRequestSelection(request: Request) {
  const selection = learningProfileSelectionFromRequest(request)
  return selection.state === 'valid'
    ? selection
    : {
        state: 'denied' as const,
        status: 400,
        code: 'INVALID_LEARNING_PROFILE',
        message: 'A seleção do perfil de estudo é inválida.',
      }
}

/** The header binds the document; only Auth can grant the selected profile's ownership. */
export function learningDeliveryDocumentError(
  request: Request,
  selection: Extract<LearningProfileSelection, { state: 'valid' }>,
  actor: LearningDeliveryActor,
): LearningDeliveryDenied | null {
  const session = learningDeliveryAccountActor(actor),
    writes = request.method !== 'GET' && request.method !== 'HEAD'
  if (
    (selection.documentSessionId !== null && selection.documentSessionId !== session.sessionId) ||
    (selection.profileId !== null && writes && selection.documentSessionId !== session.sessionId)
  )
    return {
      state: 'denied',
      status: 409,
      code: 'SESSION_CHANGED',
      message: 'O perfil ou a sessão mudou. Abra esta página novamente.',
    }
  return null
}

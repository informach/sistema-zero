import {
  type LearningDeliveryActor,
  learningDeliveryAccountActor,
} from '@sistemazero/core/learning-identity'
import { learningDeliveryActor } from '../lib/learning-delivery-actor'
import {
  type LearningProfileSelection,
  learningProfileSelectionFromRequest,
} from '../lib/learning-profile-selection'
import type { SessionUser } from '../lib/types'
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

/** Caller already verified the local session. The receiving service still proves current ownership. */
export function learningDeliveryRequestActor(
  request: Request,
  user: SessionUser,
): { state: 'resolved'; actor: LearningDeliveryActor } | LearningDeliveryDenied {
  const selection = learningDeliveryRequestSelection(request)
  if (selection.state === 'denied') return selection
  const actor = learningDeliveryActor(user, selection.profileId)
  if (!actor)
    return {
      state: 'denied',
      status: 403,
      code: 'FORBIDDEN',
      message: 'Esta sessão não permite esta operação.',
    }
  return learningDeliveryDocumentError(request, selection, actor) ?? { state: 'resolved', actor }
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

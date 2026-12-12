import {
  type LearningDeliveryActor,
  learningDeliveryAccountActor,
} from '@sistemazero/core/learning-identity'
import { learningDeliveryActor } from '../lib/learning-delivery-actor'
import { SessionUnavailableError } from '../lib/session-errors'
import type { SessionUser } from '../lib/types'
import type { GatewayModule } from './gateway'
import {
  type LearningDeliveryDenied,
  learningDeliveryDocumentError,
  learningDeliveryRequestSelection,
} from './learning-delivery-request'
import type { SessionModule } from './session'

export type LearningDeliverySession =
  | { state: 'resolved'; user: SessionUser; actor: LearningDeliveryActor }
  | LearningDeliveryDenied

export async function readLearningDeliveryRequest(
  session: Pick<SessionModule, 'getSession' | 'verifyAccessToken'>,
  gateway: Pick<GatewayModule, 'refreshSession'>,
  request: Request,
  requiredKind?: LearningDeliveryActor['kind'],
): Promise<LearningDeliverySession> {
  const selection = learningDeliveryRequestSelection(request)
  if (selection.state === 'denied') return selection
  const current = await readLearningDeliverySession(session, gateway, selection.profileId)
  if (current.state === 'resolved' && requiredKind && current.actor.kind !== requiredKind)
    return {
      state: 'denied',
      status: 403,
      code: 'FORBIDDEN',
      message: 'Esta sessão não permite esta operação.',
    }
  return current.state === 'resolved'
    ? (learningDeliveryDocumentError(request, selection, current.actor) ?? current)
    : current
}

/** Renova uma vez o documento expirado para exibição; só claims estritamente verificadas podem acompanhar cópias S2S. */
export async function readLearningDeliverySession(
  session: Pick<SessionModule, 'getSession' | 'verifyAccessToken'>,
  gateway: Pick<GatewayModule, 'refreshSession'>,
  selectedProfileId: string | null = null,
): Promise<LearningDeliverySession> {
  let user: SessionUser | null
  try {
    user = await session.getSession()
  } catch (error) {
    if (error instanceof SessionUnavailableError)
      return {
        state: 'denied',
        status: 503,
        code: 'SESSION_UNAVAILABLE',
        message: 'Não foi possível conferir sua sessão agora. Tente novamente.',
      }
    throw error
  }
  if (!user)
    return { state: 'denied', status: 401, code: 'UNAUTHORIZED', message: 'Sessão expirada.' }
  if (user.act || user.status !== 'active')
    return {
      state: 'denied',
      status: 403,
      code: 'FORBIDDEN',
      message: 'Não é possível enviar nesta sessão.',
    }
  let actor = learningDeliveryActor(user, selectedProfileId)
  if (!actor || Date.parse(actor.sessionExpiresAt) <= Date.now()) {
    const previousActor = actor
    const renewed = await gateway.refreshSession()
    if (renewed.state === 'unavailable')
      return {
        state: 'denied',
        status: 503,
        code: 'SESSION_UNAVAILABLE',
        message: 'Não foi possível conferir sua sessão agora. Tente novamente.',
      }
    if (renewed.state !== 'renewed')
      return {
        state: 'denied',
        status: 401,
        code: 'UNAUTHORIZED',
        message: 'Entre novamente para enviar a atividade.',
      }
    const verdict = await session.verifyAccessToken(renewed.accessToken)
    if (!verdict.ok)
      return {
        state: 'denied',
        status: verdict.unavailable ? 503 : 401,
        code: verdict.unavailable ? 'SESSION_UNAVAILABLE' : 'UNAUTHORIZED',
        message: 'Não foi possível conferir sua sessão agora. Entre novamente.',
      }
    if (
      verdict.user.id !== user.id ||
      verdict.user.activeProfile?.accountId !== user.activeProfile?.accountId
    )
      return {
        state: 'denied',
        status: 409,
        code: 'VIEWER_CHANGED',
        message: 'O perfil mudou. Abra esta página de novo.',
      }
    user = verdict.user
    actor = learningDeliveryActor(user, selectedProfileId)
    if (
      previousActor &&
      actor &&
      learningDeliveryAccountActor(previousActor).sessionId !==
        learningDeliveryAccountActor(actor).sessionId
    )
      return {
        state: 'denied',
        status: 409,
        code: 'VIEWER_CHANGED',
        message: 'A sessão mudou. Abra esta página de novo.',
      }
  }
  if (!actor || Date.parse(actor.sessionExpiresAt) <= Date.now())
    return {
      state: 'denied',
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Entre novamente para enviar a atividade.',
    }
  return { state: 'resolved', user, actor }
}

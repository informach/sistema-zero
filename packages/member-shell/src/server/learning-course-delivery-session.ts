import type { InstitutionLinkClaim } from '@sistemazero/core/institutions'
import {
  type LearningCourseDeliveryActor,
  learningDeliveryAccountActor,
} from '@sistemazero/core/learning-identity'
import type { SessionApp } from '@sistemazero/core/security'
import { learningDeliveryActor } from '../lib/learning-delivery-actor'
import { SessionUnavailableError } from '../lib/session-errors'
import type { SessionUser } from '../lib/types'
import type { GatewayModule } from './gateway'
import {
  type LearningDeliveryDenied as Denied,
  learningDeliveryDocumentError,
  learningDeliveryRequestSelection,
} from './learning-delivery-request'
import type { SessionModule } from './session'

function actorOf(
  user: SessionUser,
  selectedProfileId: string | null,
): LearningCourseDeliveryActor | null {
  if (user.act || user.status !== 'active') return null
  return learningDeliveryActor(user, selectedProfileId)
}
/**
 * Revisão da A4: o app e os vínculos (claim `inst`) do token verificado. O registro do download de
 * material é S2S, sem os cabeçalhos da sessão; o Members usa isto para decidir onde o curso vale (a
 * trilha do Escola, o canônico da Jornada no Família), como nos caminhos com a sessão. Sem o app
 * (o desktop de marketing), nada: vale a régua de antes.
 */
export interface LearningCourseDeliveryContext {
  app: SessionApp
  institutions: InstitutionLinkClaim[]
}

export function learningCourseDeliveryContext(
  user: SessionUser,
): LearningCourseDeliveryContext | undefined {
  return user.app ? { app: user.app, institutions: [...(user.institutions ?? [])] } : undefined
}

export type LearningCourseDeliverySession =
  | Denied
  | {
      state: 'resolved'
      user: SessionUser
      actor: LearningCourseDeliveryActor
      context?: LearningCourseDeliveryContext
    }

export async function readLearningCourseDeliveryRequest(
  session: Pick<SessionModule, 'getSession' | 'verifyAccessToken'>,
  gateway: Pick<GatewayModule, 'refreshSession'>,
  request: Request,
): Promise<LearningCourseDeliverySession> {
  const selection = learningDeliveryRequestSelection(request)
  if (selection.state === 'denied') return selection
  const current = await readLearningCourseDeliverySession(session, gateway, selection.profileId)
  return current.state === 'resolved'
    ? (learningDeliveryDocumentError(request, selection, current.actor) ?? current)
    : current
}

/** O download de material aceita curso parental pela sessão própria; nunca promove responsável a aluno infantil. */
export async function readLearningCourseDeliverySession(
  session: Pick<SessionModule, 'getSession' | 'verifyAccessToken'>,
  gateway: Pick<GatewayModule, 'refreshSession'>,
  selectedProfileId: string | null = null,
): Promise<LearningCourseDeliverySession> {
  const denied = (status: number, code: string, message: string): Denied => ({
    state: 'denied',
    status,
    code,
    message,
  })
  let user: SessionUser | null
  try {
    user = await session.getSession()
  } catch (error) {
    if (error instanceof SessionUnavailableError)
      return denied(
        503,
        'SESSION_UNAVAILABLE',
        'Não foi possível conferir sua sessão agora. Tente novamente.',
      )
    throw error
  }
  if (!user) return denied(401, 'UNAUTHORIZED', 'Entre novamente para baixar o material.')
  if (user.act || user.status !== 'active')
    return denied(403, 'FORBIDDEN', 'Esta sessão não registra progresso de estudo.')
  let actor = actorOf(user, selectedProfileId)
  if (!actor || Date.parse(actor.sessionExpiresAt) <= Date.now()) {
    const previousActor = actor
    const renewed = await gateway.refreshSession()
    if (renewed.state === 'unavailable')
      return denied(
        503,
        'SESSION_UNAVAILABLE',
        'Não foi possível conferir sua sessão agora. Tente novamente.',
      )
    if (renewed.state !== 'renewed')
      return denied(401, 'UNAUTHORIZED', 'Entre novamente para baixar o material.')
    const verdict = await session.verifyAccessToken(renewed.accessToken)
    if (!verdict.ok)
      return denied(
        verdict.unavailable ? 503 : 401,
        verdict.unavailable ? 'SESSION_UNAVAILABLE' : 'UNAUTHORIZED',
        'Não foi possível conferir sua sessão agora.',
      )
    if (
      verdict.user.id !== user.id ||
      verdict.user.activeProfile?.accountId !== user.activeProfile?.accountId ||
      verdict.user.kids?.kind !== user.kids?.kind
    )
      return denied(409, 'VIEWER_CHANGED', 'A sessão mudou. Abra o material novamente.')
    user = verdict.user
    actor = actorOf(user, selectedProfileId)
    if (
      previousActor &&
      actor &&
      learningDeliveryAccountActor(previousActor).sessionId !==
        learningDeliveryAccountActor(actor).sessionId
    )
      return denied(409, 'VIEWER_CHANGED', 'A sessão mudou. Abra o material novamente.')
  }
  if (!actor || Date.parse(actor.sessionExpiresAt) <= Date.now())
    return denied(401, 'UNAUTHORIZED', 'Entre novamente para baixar o material.')
  const context = learningCourseDeliveryContext(user)
  return { state: 'resolved', user, actor, ...(context ? { context } : {}) }
}

import {
  type LearningCourseDeliveryActor,
  LearningCourseDeliveryActorSchema,
} from '@sistemazero/core/learning-identity'
import { learningDeliveryActor } from '../lib/learning-delivery-actor'
import { SessionUnavailableError } from '../lib/session-errors'
import type { SessionUser } from '../lib/types'
import type { GatewayModule } from './gateway'
import type { SessionModule } from './session'

function actorOf(user: SessionUser): LearningCourseDeliveryActor | null {
  if (user.act || user.status !== 'active') return null
  if (user.kids?.kind !== 'parent') return learningDeliveryActor(user)
  const parsed = LearningCourseDeliveryActorSchema.safeParse({
    kind: 'parent_account',
    accountId: user.id,
    parentSessionId: user.kids.sessionId,
    sessionExpiresAt: user.sessionExpiresAt,
  })
  return parsed.success && !user.activeProfile ? parsed.data : null
}
type Denied = { state: 'denied'; status: number; code: string; message: string }
export type LearningCourseDeliverySession =
  | Denied
  | { state: 'resolved'; user: SessionUser; actor: LearningCourseDeliveryActor }

/** O download de material aceita curso parental pela sessão própria; nunca promove responsável a aluno infantil. */
export async function readLearningCourseDeliverySession(
  session: Pick<SessionModule, 'getSession' | 'verifyAccessToken'>,
  gateway: Pick<GatewayModule, 'refreshSession'>,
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
  let actor = actorOf(user)
  if (!actor || Date.parse(actor.sessionExpiresAt) <= Date.now()) {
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
    actor = actorOf(user)
  }
  if (!actor || Date.parse(actor.sessionExpiresAt) <= Date.now())
    return denied(401, 'UNAUTHORIZED', 'Entre novamente para baixar o material.')
  return { state: 'resolved', user, actor }
}

import { DomainError } from '@sistemazero/core/errors'
import { ForbiddenError } from '@sistemazero/core/http'
import {
  type ResolvedStaffConversationAuthorization,
  ResolvedStaffConversationAuthorizationSchema,
  type StaffConversationRequest,
} from '@sistemazero/core/staff'

export class StaffConversationAuthorityUnavailableError extends DomainError {
  readonly code = 'STAFF_AUTHORITY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir a autorização da equipe agora. Tente novamente.')
  }
}

/** Real own staff session, not resource authorization or a learner identity. */
export function captureStaffConversationWindow(
  input: ResolvedStaffConversationAuthorization,
  action: StaffConversationRequest['action'],
  clock: () => Date,
) {
  const authorization = ResolvedStaffConversationAuthorizationSchema.readonly().parse(input),
    started = clock().getTime(),
    checkedAt = Date.parse(authorization.checkedAt),
    deadline = Date.parse(authorization.validUntil)
  if (authorization.request.action !== action)
    throw new ForbiddenError('Finalidade de atendimento incompatível.')
  if (!Number.isFinite(started) || checkedAt > started || deadline <= started)
    throw new StaffConversationAuthorityUnavailableError()
  const assertCurrent = () => {
    const current = clock().getTime()
    if (!Number.isFinite(current) || current < started || current >= deadline)
      throw new StaffConversationAuthorityUnavailableError()
    return current
  }
  return { authorization, deadline, assertCurrent }
}

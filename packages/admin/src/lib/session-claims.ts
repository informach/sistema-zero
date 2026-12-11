import { resolveGuardianSessionCarrier } from '@sistemazero/core/security'
import type { SessionUser } from './types'

/** Só projeta claims já verificadas pelo servidor; a autoridade atual continua no Auth. */
export function sessionUserFromClaims(payload: Record<string, unknown>): SessionUser | null {
  if (payload.typ !== 'access') return null
  const { sub, email, firstName, lastName, role, status } = payload
  if (typeof sub !== 'string' || typeof role !== 'string' || typeof status !== 'string') return null
  const regular = resolveGuardianSessionCarrier({
    kidsPresent: payload.kids !== undefined,
    regularSessionId: payload.sid,
    regularAuthenticatedAt: payload.auth_time,
    profile: payload.pfl !== undefined,
    impersonation: payload.act !== undefined,
    desktop: payload.desktop !== undefined,
  })
  return {
    id: sub,
    email: typeof email === 'string' ? email : '',
    firstName: typeof firstName === 'string' ? firstName : '',
    lastName: typeof lastName === 'string' ? lastName : '',
    role,
    status,
    ...(regular ? { regularSessionId: regular.sessionId } : {}),
  }
}

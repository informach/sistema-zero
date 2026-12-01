import { DomainError } from '@sistemazero/core/errors'
import { ForbiddenError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import {
  type ResolvedStaffAccessRightsAuthorization,
  ResolvedStaffAccessRightsAuthorizationSchema,
  StaffAccessRightsAuthorizationSchema,
  type StaffAccessRightsRequest,
  StaffAccessRightsRequestSchema,
} from '@sistemazero/core/staff'
import type { StaffAccessRightsAuthority } from '../ports/staff-access-rights-authority.port'

export class StaffAccessRightsUnavailableError extends DomainError {
  readonly code = 'STAFF_AUTHORITY_UNAVAILABLE'
  constructor() {
    super('Não conseguimos conferir a autorização da equipe agora. Tente novamente.')
  }
}

export type AccessRightsAdminWindow = Readonly<{
  authorization: ResolvedStaffAccessRightsAuthorization
  deadline: number
  assertCurrent(): number
}>

/** The original Auth deadline is never renewed by a projection, retry or SQL lock. */
export function captureAccessRightsAdminWindow(
  input: ResolvedStaffAccessRightsAuthorization,
  request: StaffAccessRightsRequest,
  clock: () => Date,
): AccessRightsAdminWindow {
  const authorization = ResolvedStaffAccessRightsAuthorizationSchema.parse(input),
    at = clock().getTime(),
    deadline = Date.parse(authorization.validUntil)
  if (
    authorization.request.purpose !== request.purpose ||
    authorization.request.action !== request.action ||
    authorization.request.actor.userId !== request.actor.userId ||
    authorization.request.actor.sessionId !== request.actor.sessionId ||
    !Number.isFinite(at) ||
    Date.parse(authorization.checkedAt) > at ||
    at >= deadline
  )
    throw new StaffAccessRightsUnavailableError()
  if (
    request.action !== 'read' &&
    !(TEAM_ADMIN_ROLES as readonly string[]).includes(authorization.role)
  )
    throw new ForbiddenError('Só a administração concede ou revoga acesso.')
  return Object.freeze({
    authorization,
    deadline,
    assertCurrent() {
      const now = clock().getTime()
      if (!Number.isFinite(now) || now < at || now >= deadline)
        throw new StaffAccessRightsUnavailableError()
      return now
    },
  })
}

export async function authorizeAccessRightsAdmin(
  authority: StaffAccessRightsAuthority | undefined,
  input: StaffAccessRightsRequest,
  clock: () => Date,
): Promise<AccessRightsAdminWindow> {
  const request = StaffAccessRightsRequestSchema.parse(input)
  if (!authority) throw new StaffAccessRightsUnavailableError()
  let result: ReturnType<typeof StaffAccessRightsAuthorizationSchema.parse>
  try {
    result = StaffAccessRightsAuthorizationSchema.parse(await authority.read(request))
  } catch {
    throw new StaffAccessRightsUnavailableError()
  }
  if (
    result.request.purpose !== request.purpose ||
    result.request.action !== request.action ||
    result.request.actor.userId !== request.actor.userId ||
    result.request.actor.sessionId !== request.actor.sessionId
  )
    throw new StaffAccessRightsUnavailableError()
  if (result.state === 'denied')
    throw new ForbiddenError('Entre com uma sessão própria da equipe autorizada.')
  return captureAccessRightsAdminWindow(result, request, clock)
}

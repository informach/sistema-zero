import {
  StaffAccessRightsAuthorizationSchema,
  StaffAccessRightsRequestSchema,
} from '@sistemazero/core/staff'
import {
  captureAccessRightsAdminWindow,
  StaffAccessRightsUnavailableError,
} from '../../domain/access-rights/admin-authorization'
import type { StaffAccessRightsAuthority } from '../../domain/ports/staff-access-rights-authority.port'

/** Activate only after the purpose-specific Auth producer SHA is confirmed deployed. */
export function createStaffAccessRightsAuthorityHttpGateway(options: {
  baseUrl: string
  internalToken: string | undefined
  clock: () => Date
  fetchImpl?: (url: URL, init?: RequestInit) => Promise<Response>
}): StaffAccessRightsAuthority {
  const url = new URL('/auth/internal/staff-access-rights-authority', options.baseUrl),
    send = options.fetchImpl ?? fetch
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('URL de autorização inválida.')
  return {
    async read(input) {
      const request = StaffAccessRightsRequestSchema.parse(input),
        start = options.clock().getTime()
      if (!options.internalToken?.trim() || !Number.isFinite(start))
        throw new StaffAccessRightsUnavailableError()
      try {
        const response = await send(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(2000),
        })
        if (response.status !== 200) throw new StaffAccessRightsUnavailableError()
        const result = StaffAccessRightsAuthorizationSchema.parse(await response.json()),
          completed = options.clock().getTime()
        if (
          !Number.isFinite(completed) ||
          completed < start ||
          result.request.purpose !== request.purpose ||
          result.request.action !== request.action ||
          result.request.actor.userId !== request.actor.userId ||
          result.request.actor.sessionId !== request.actor.sessionId
        )
          throw new StaffAccessRightsUnavailableError()
        if (result.state === 'resolved')
          captureAccessRightsAdminWindow(result, request, options.clock).assertCurrent()
        return result
      } catch {
        throw new StaffAccessRightsUnavailableError()
      }
    },
  }
}

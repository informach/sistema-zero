import {
  StaffConversationAuthorizationSchema,
  StaffConversationRequestSchema,
} from '@sistemazero/core/staff'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from '../../domain/conversations/staff-conversation-authorization'
import type { StaffConversationAuthority } from '../../domain/ports/staff-conversation-authority.port'

/** Prepared consumer: register only after confirming the new Auth producer is deployed. */
export function createStaffConversationAuthorityHttpGateway(options: {
  baseUrl: string
  internalToken: string | undefined
  timeoutMs?: number
  fetchImpl?: (url: URL, init?: RequestInit) => Promise<Response>
  clock: () => Date
}): StaffConversationAuthority {
  const url = new URL('/auth/internal/staff-conversation-authority', options.baseUrl),
    send = options.fetchImpl ?? fetch
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('URL de autorização inválida.')
  return {
    async read(input) {
      const request = StaffConversationRequestSchema.parse(input),
        started = options.clock().getTime()
      if (!options.internalToken?.trim() || !Number.isFinite(started))
        throw new StaffConversationAuthorityUnavailableError()
      try {
        const response = await send(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(options.timeoutMs ?? 2000),
        })
        if (response.status !== 200) throw new StaffConversationAuthorityUnavailableError()
        const result = StaffConversationAuthorizationSchema.parse(await response.json()),
          completed = options.clock().getTime()
        if (
          !Number.isFinite(completed) ||
          completed < started ||
          result.request.actor.userId !== request.actor.userId ||
          result.request.actor.sessionId !== request.actor.sessionId ||
          result.request.action !== request.action
        )
          throw new StaffConversationAuthorityUnavailableError()
        if (result.state === 'resolved')
          captureStaffConversationWindow(result, request.action, options.clock).assertCurrent()
        return result
      } catch {
        throw new StaffConversationAuthorityUnavailableError()
      }
    },
  }
}

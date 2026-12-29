import {
  StaffRecipientDirectoryRequestSchema,
  StaffRecipientDirectorySchema,
} from '@sistemazero/core/staff'
import { StaffConversationAuthorityUnavailableError } from '../../domain/conversations/staff-conversation-authorization'
import { captureStaffRecipientDirectory } from '../../domain/conversations/staff-recipient-directory'
import type { StaffRecipientDirectorySource } from '../../domain/ports/staff-recipient-directory.port'

/** Prepared consumer: compose only after confirming the actual Auth producer deployment. */
export function createStaffRecipientDirectoryHttpGateway(options: {
  baseUrl: string
  internalToken: string | undefined
  timeoutMs?: number
  fetchImpl?: (url: URL, init?: RequestInit) => Promise<Response>
  clock: () => Date
}): StaffRecipientDirectorySource {
  const url = new URL('/auth/internal/staff-recipient-directory', options.baseUrl),
    send = options.fetchImpl ?? fetch
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('URL do diretório inválida.')
  return {
    async read(input) {
      const request = StaffRecipientDirectoryRequestSchema.parse(input),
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
        const result = StaffRecipientDirectorySchema.parse(await response.json()),
          completed = options.clock().getTime()
        if (!Number.isFinite(completed) || completed < started)
          throw new StaffConversationAuthorityUnavailableError()
        return captureStaffRecipientDirectory(result, request, options.clock).directory
      } catch {
        throw new StaffConversationAuthorityUnavailableError()
      }
    },
  }
}

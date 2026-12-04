import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import {
  TEAM_OPERATION_AUTHORITY_PATH,
  TeamOperationAuthoritySchema,
} from '@sistemazero/core/team-operations/authority'
import type { TeamAuthorityPort } from '../../domain/ports/team-authority.port'
import { TeamAuthorityUnavailableError } from '../../domain/team/team-operation-context'
export function createTeamAuthorityClient(input: {
  gatewayUrl: string | undefined
  secret: string | undefined
  fetchImpl?: typeof fetch
}): TeamAuthorityPort {
  return {
    async read(request, window) {
      if (!input.gatewayUrl || !input.secret) throw new TeamAuthorityUnavailableError()
      const body = JSON.stringify(request),
        at = window.clock().getTime(),
        remaining = window.deadline - at
      if (!Number.isFinite(remaining) || remaining <= 0) throw new TeamAuthorityUnavailableError()
      const ts = Math.floor(Date.now() / 1000),
        signature = signHmac(
          input.secret,
          canonicalHmacMessage({ method: 'POST', path: TEAM_OPERATION_AUTHORITY_PATH, body }),
          ts,
        )
      try {
        const response = await (input.fetchImpl ?? fetch)(
          new URL(TEAM_OPERATION_AUTHORITY_PATH, input.gatewayUrl),
          {
            method: 'POST',
            redirect: 'error',
            cache: 'no-store',
            headers: {
              'content-type': 'application/json',
              'x-consumer-id': 'helpdesk',
              'x-signature': `t=${ts},v1=${signature}`,
            },
            body,
            signal: AbortSignal.timeout(Math.max(1, Math.floor(remaining))),
          },
        )
        window.clock()
        if (response.status !== 200) throw new TeamAuthorityUnavailableError()
        const frame = TeamOperationAuthoritySchema.parse(await response.json())
        window.clock()
        return frame
      } catch {
        throw new TeamAuthorityUnavailableError()
      }
    },
  }
}

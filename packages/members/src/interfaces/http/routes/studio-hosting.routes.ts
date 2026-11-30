import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { multiplayerErrorView } from '@sistemazero/core/multiplayer'
import { Elysia, t } from 'elysia'
import type { HostingPolicyService } from '../../../application/studio/hosting-policy.service'
import { PublicationOwnershipUnresolvedError } from '../../../domain/studio/publication-binding.errors'
import { assertInternalCaller } from '../auth'

/** Private financial gate; intentionally absent from public gateway routes. */
export function studioHostingRoutes(deps: {
  hostingPolicy?: HostingPolicyService
  internalToken?: string
}) {
  return new Elysia().post(
    '/authorize-execution',
    async ({ body, headers, set, request }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (!deps.internalToken || !deps.hostingPolicy) {
        set.status = 503
        return { error: multiplayerErrorView('SERVICE_UNAVAILABLE', 'operator') }
      }
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      try {
        return await deps.hostingPolicy.authorizeExecution(body, { signal: request.signal })
      } catch (error) {
        const code =
          error instanceof PublicationOwnershipUnresolvedError
            ? 'OWNERSHIP_UNRESOLVED'
            : 'SERVICE_UNAVAILABLE'
        const result = multiplayerErrorView(code, 'operator')
        set.status = result.httpStatus
        return { error: result }
      }
    },
    {
      body: t.Object(
        {
          publicationId: t.String({ pattern: IDENTITY_UUID_PATTERN }),
          revision: t.String({ pattern: '^[a-f0-9]{64}$' }),
          mode: t.Union([t.Literal('individual'), t.Literal('multiplayer')]),
        },
        { additionalProperties: false },
      ),
    },
  )
}

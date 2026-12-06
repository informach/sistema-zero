import { ValidationError } from '@sistemazero/core/errors'
import {
  GUARDED_PROFILE_DISCOVERY_PATH,
  GuardedProfileDiscoveryRequestSchema,
} from '@sistemazero/core/family-identity/guarded-profile-discovery'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { DiscoverGuardedProfilesService } from '../../../application/internal/discover-guarded-profiles.service'
import { requireInternalFactSource } from '../internal-auth'

export function guardedProfileDiscoveryRoutes(deps: {
  service: DiscoverGuardedProfilesService
  internalToken?: string
}) {
  return new Elysia({ name: 'guarded-profile-discovery' })
    .onRequest(({ request, set }) => {
      if (new URL(request.url).pathname === GUARDED_PROFILE_DISCOVERY_PATH)
        set.headers['cache-control'] = 'private, no-store'
    })
    .onTransform(({ headers, request }) => {
      requireInternalFactSource(headers, deps.internalToken)
      if (headers['x-consumer-id'] !== 'members')
        throw new UnauthorizedError('Origem interna inválida.')
      if (new URL(request.url).search) throw new ValidationError('Use somente o corpo privado.')
    })
    .post(GUARDED_PROFILE_DISCOVERY_PATH, ({ body, request }) => {
      const parsed = GuardedProfileDiscoveryRequestSchema.safeParse(body)
      if (!parsed.success) throw new ValidationError('Pedido de descoberta inválido.')
      return deps.service.execute(parsed.data, request.signal)
    })
}

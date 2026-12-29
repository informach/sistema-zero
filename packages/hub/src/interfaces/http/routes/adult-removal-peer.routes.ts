import { AdultRemovalPeerRequestSchema } from '@sistemazero/core/account-removal/peer'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { AdultRemovalPeerService } from '../../../application/account-removal/adult-removal-peer.service'
import { assertInternalCaller } from '../auth'

/** POST privado do worker do Auth (S2S direto). Token obrigatório; nada de identidade de navegador. */
export function adultRemovalPeerRoutes(deps: {
  service: AdultRemovalPeerService
  internalToken: string
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (headers.authorization || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Origem interna inválida.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .post('/hub/internal/adult-removal/peer', ({ body }) => deps.service.purge(body), {
      body: AdultRemovalPeerRequestSchema.unwrap(),
    })
}

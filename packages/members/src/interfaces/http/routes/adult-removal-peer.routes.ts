import { timingSafeEqual } from 'node:crypto'
import { AdultRemovalPeerRequestSchema } from '@sistemazero/core/account-removal/peer'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { AdultRemovalPeerService } from '../../../application/account-removal/adult-removal-peer.service'

function sameToken(provided: string | undefined, expected: string) {
  if (!provided) return false
  const a = Buffer.from(provided),
    b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

/**
 * POST privado chamado só pelo worker do Auth (S2S direto, fora do Gateway). Exige o token
 * interno configurado inclusive em dev e recusa identidade de navegador (Bearer/x-auth-*).
 */
export function adultRemovalPeerRoutes(deps: {
  service: AdultRemovalPeerService
  internalToken: string | undefined
}) {
  return new Elysia()
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (
        !deps.internalToken ||
        headers.authorization ||
        Object.keys(headers).some((name) => name.startsWith('x-auth-')) ||
        !sameToken(headers['x-internal-token'], deps.internalToken)
      )
        throw new UnauthorizedError('Origem interna inválida.')
    })
    .post('/members/internal/adult-removal/peer', ({ body }) => deps.service.purge(body), {
      body: AdultRemovalPeerRequestSchema.unwrap(),
    })
}

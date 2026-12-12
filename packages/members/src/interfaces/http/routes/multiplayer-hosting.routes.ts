import { UnauthorizedError } from '@sistemazero/core/http'
import {
  HOSTING_DECISIONS_PATH,
  HOSTING_DECISIONS_TOKEN_HEADER,
} from '@sistemazero/core/multiplayer/hosting-decision'
import { safeEqual } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import type { MultiplayerHostingService } from '../../../application/studio/multiplayer-hosting.service'

/**
 * Fronteira privada S2S do Multiplayer (Etapa 5.1). Sem rota no gateway; token próprio, que só
 * abre esta pergunta. A identidade viaja NO CORPO, como a borda a deu ao Multiplayer: um
 * `x-auth-*` ou `authorization` neste pedido é recusado, para nada de fora virar identidade.
 */
export function multiplayerHostingRoutes(deps: {
  service: Pick<MultiplayerHostingService, 'decide'>
  token: string | undefined
}) {
  return new Elysia({ name: 'multiplayer-hosting' })
    .onTransform(({ headers }) => {
      const provided = headers[HOSTING_DECISIONS_TOKEN_HEADER]
      if (!deps.token || !provided || !safeEqual(provided, deps.token))
        throw new UnauthorizedError('Pergunta do Multiplayer sem token válido.')
      if (headers.authorization || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Use o corpo da pergunta do Multiplayer.')
    })
    .post(HOSTING_DECISIONS_PATH, async ({ body, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      return deps.service.decide(body)
    })
}

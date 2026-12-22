import { UnauthorizedError } from '@sistemazero/core/http'
import {
  HOSTING_DECISIONS_PATH,
  HOSTING_DECISIONS_TOKEN_HEADER,
} from '@sistemazero/core/multiplayer/hosting-decision'
import { PLAY_PEOPLE_PATH } from '@sistemazero/core/multiplayer/invitation'
import { safeEqual } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import type { MultiplayerHostingService } from '../../../application/studio/multiplayer-hosting.service'
import type { MultiplayerPlayPeopleService } from '../../../application/studio/multiplayer-play-people.service'

/**
 * Fronteira privada S2S do Multiplayer (Etapa 5.1). Sem rota no gateway; token próprio, que só
 * abre esta pergunta. A identidade viaja NO CORPO, como a borda a deu ao Multiplayer: um
 * `x-auth-*` ou `authorization` neste pedido é recusado, para nada de fora virar identidade.
 */
export function multiplayerHostingRoutes(deps: {
  service: Pick<MultiplayerHostingService, 'decide'>
  token: string | undefined
  /** 5.3b: o apelido público e a guarda de quem é de outra família. Sem ela, a rota é 404. */
  people?: Pick<MultiplayerPlayPeopleService, 'answer'>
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
    .post(PLAY_PEOPLE_PATH, async ({ body, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      if (!deps.people) {
        set.status = 404
        return { error: { code: 'NOT_FOUND' } }
      }
      return deps.people.answer(body)
    })
}

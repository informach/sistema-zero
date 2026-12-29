import { UnauthorizedError } from '@sistemazero/core/http'
import {
  PUBLICATION_AUTHOR_PATH,
  PublicationAuthorRequestSchema,
} from '@sistemazero/core/multiplayer/hosted-play'
import {
  HOSTING_DECISIONS_PATH,
  HOSTING_DECISIONS_TOKEN_HEADER,
  HostingDecisionRequestSchema,
} from '@sistemazero/core/multiplayer/hosting-decision'
import {
  HOSTING_RIGHTS_PATH,
  HostingRightsRequestSchema,
} from '@sistemazero/core/multiplayer/hosting-rights'
import { PLAY_PEOPLE_PATH, PlayPeopleRequestSchema } from '@sistemazero/core/multiplayer/invitation'
import { safeEqual } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import type { HostedPlayService } from '../../../application/studio/hosted-play.service'
import type { HostingRightsService } from '../../../application/studio/hosting-rights.service'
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
  /** MP-27: o autor do post visível, para a sala de uma publicação. Sem ela, a rota é 404. */
  publicationAuthor?: Pick<HostedPlayService, 'publicationAuthor'>
  /**
   * MP-47/48 (28/12/2026): o direito de abrir salas resolvido (prazo, fonte e carências), para o
   * cartão das salas da criança no Família e o Admin. Sem ele, a rota é 404.
   */
  rights?: Pick<HostingRightsService, 'answer'>
}) {
  return (
    new Elysia({ name: 'multiplayer-hosting' })
      .onTransform(({ headers }) => {
        const provided = headers[HOSTING_DECISIONS_TOKEN_HEADER]
        if (!deps.token || !provided || !safeEqual(provided, deps.token))
          throw new UnauthorizedError('Pergunta do Multiplayer sem token válido.')
        if (
          headers.authorization ||
          Object.keys(headers).some((name) => name.startsWith('x-auth-'))
        )
          throw new UnauthorizedError('Use o corpo da pergunta do Multiplayer.')
      })
      // O corpo é conferido na rota (MP-56): fora do contrato é 400, nunca um 500 do serviço.
      .post(
        HOSTING_DECISIONS_PATH,
        async ({ body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          return deps.service.decide(body)
        },
        { body: HostingDecisionRequestSchema },
      )
      .post(
        PLAY_PEOPLE_PATH,
        async ({ body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.people) {
            set.status = 404
            return { error: { code: 'NOT_FOUND' } }
          }
          return deps.people.answer(body)
        },
        { body: PlayPeopleRequestSchema },
      )
      .post(
        PUBLICATION_AUTHOR_PATH,
        async ({ body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.publicationAuthor) {
            set.status = 404
            return { error: { code: 'NOT_FOUND' } }
          }
          return deps.publicationAuthor.publicationAuthor(body)
        },
        { body: PublicationAuthorRequestSchema },
      )
      .post(
        HOSTING_RIGHTS_PATH,
        async ({ body, set }) => {
          set.headers['cache-control'] = 'private, no-store'
          if (!deps.rights) {
            set.status = 404
            return { error: { code: 'NOT_FOUND' } }
          }
          return deps.rights.answer(body)
        },
        { body: HostingRightsRequestSchema },
      )
  )
}

import { HostedPlayRequestSchema } from '@sistemazero/core/multiplayer/hosted-play'
import { Elysia } from 'elysia'
import type { HostedPlayService } from '../../../application/studio/hosted-play.service'
import { HostedPlayUnavailableError } from '../../../application/studio/hosted-play.service'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'

export const HOSTED_PLAY_PATH = '/members/internal/studio/hosted-play'

/**
 * MP-26: o BFF pergunta antes de entregar qualquer coisa que execute um jogo do Mural (o `/jogar`,
 * o remix, o ambiente Python público e os arquivos Pro). Só o member-shell, com o token interno.
 * Sem o serviço configurado, a rota responde indisponível (nunca "pode jogar").
 */
export function studioHostedPlayRoutes(deps: {
  service?: Pick<HostedPlayService, 'decide'>
  internalToken?: string
}) {
  return new Elysia({ name: 'studio-hosted-play' })
    .onTransform(({ headers }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      assertMemberShellConsumer(headers['x-consumer-id'])
    })
    .post(
      HOSTED_PLAY_PATH,
      async ({ body, set }) => {
        set.headers['Cache-Control'] = 'private, no-store'
        if (!deps.service) throw new HostedPlayUnavailableError()
        return deps.service.decide(body)
      },
      { body: HostedPlayRequestSchema },
    )
}

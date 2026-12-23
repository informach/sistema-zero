import { StudioMultiplayerRoomRuntimeRequestSchema } from '@sistemazero/core/studio/runtime-authorization'
import { Elysia } from 'elysia'
import type { AuthorizeMultiplayerRoomRuntimeService } from '../../../application/studio/authorize-multiplayer-room-runtime.service'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'

/** MP-45: o ambiente Python do jogo da sala de quem entra, só pelo member-shell (HMAC na borda). */
export function studioMultiplayerRoomRuntimeRoutes(deps: {
  service?: AuthorizeMultiplayerRoomRuntimeService
  internalToken?: string
}) {
  return new Elysia({ name: 'studio-multiplayer-room-runtime' })
    .onTransform(({ headers }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      assertMemberShellConsumer(headers['x-consumer-id'])
    })
    .post(
      '/members/internal/studio/multiplayer-room-runtime',
      async ({ body, set }) => {
        set.headers['Cache-Control'] = 'private, no-store'
        if (!deps.service) throw new AccessDeniedError('O ambiente deste jogo não está disponível.')
        return deps.service.execute(body)
      },
      { body: StudioMultiplayerRoomRuntimeRequestSchema },
    )
}

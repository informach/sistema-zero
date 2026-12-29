import { Elysia } from 'elysia'
import type { ResolveHubGeneralActorService } from '../../../application/access/resolve-general-actor.service'
import type { ReactionService } from '../../../application/reactions/reaction.service'
import type { ReadStateService } from '../../../application/read-state/read-state.service'
import { assertInternalCaller, resolveActor } from '../auth'
import { EmojiParams, IdParams, ReactBody } from '../dtos'

export interface ReactionsRoutesDeps {
  actors: ResolveHubGeneralActorService
  reactions: ReactionService
  readState: ReadStateService
  internalToken?: string
}

/** Decodifica o emoji do path (cliente faz encodeURIComponent); fallback ao bruto. */
function decodeEmoji(raw: string): string {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

/** Reações (tópico/comentário) + marcar canal como visto. */
export function reactionsRoutes(deps: ReactionsRoutesDeps) {
  return new Elysia()
    .onBeforeHandle(async ({ headers }) =>
      assertInternalCaller(headers['x-internal-token'], deps.internalToken),
    )
    .post(
      '/hub/threads/:id/reactions',
      async ({ headers, params, body }) =>
        deps.reactions.react(
          await deps.actors.resolve(resolveActor(headers)),
          'thread',
          params.id,
          body.emoji,
        ),
      { params: IdParams, body: ReactBody },
    )
    .delete(
      '/hub/threads/:id/reactions/:emoji',
      async ({ headers, params }) =>
        deps.reactions.unreact(
          await deps.actors.resolve(resolveActor(headers)),
          'thread',
          params.id,
          decodeEmoji(params.emoji),
        ),
      { params: EmojiParams },
    )
    .post(
      '/hub/comments/:id/reactions',
      async ({ headers, params, body }) =>
        deps.reactions.react(
          await deps.actors.resolve(resolveActor(headers)),
          'comment',
          params.id,
          body.emoji,
        ),
      { params: IdParams, body: ReactBody },
    )
    .delete(
      '/hub/comments/:id/reactions/:emoji',
      async ({ headers, params }) =>
        deps.reactions.unreact(
          await deps.actors.resolve(resolveActor(headers)),
          'comment',
          params.id,
          decodeEmoji(params.emoji),
        ),
      { params: EmojiParams },
    )
    .post(
      '/hub/channels/:id/seen',
      async ({ headers, params }) =>
        deps.readState.markSeen(await deps.actors.resolve(resolveActor(headers)), params.id),
      { params: IdParams },
    )
}

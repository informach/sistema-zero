import { UnauthorizedError } from '@sistemazero/core/http'
import { PensaBoardListQuerySchema, PensaBoardSaveSchema } from '@sistemazero/core/pensa'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { PensaBoardService } from '../../../application/pensa/board.service'
import { assertInternalCaller } from '../auth'
import { ownPersonaActor, ownPersonaReadActor } from '../own-persona-actor'

export function pensaBoardRoutes(
  deps: {
    boards: Pick<
      PensaBoardService,
      'list' | 'page' | 'get' | 'history' | 'version' | 'save' | 'delete' | 'openQuestions'
    >
    internalToken?: string
  },
  audience: 'kids' | 'adult',
) {
  const params = z.strictObject({ boardId: z.uuid() })
  return (
    new Elysia({ prefix: `/members/${audience === 'adult' ? 'adult/' : ''}pensa/boards` })
      .onTransform(({ headers, set }) => {
        if (!deps.internalToken?.trim())
          throw new UnauthorizedError('Origem interna não configurada.')
        assertInternalCaller(headers['x-internal-token'], deps.internalToken)
        set.headers['cache-control'] = 'private, no-store'
      })
      .get(
        '',
        ({ headers, query }) =>
          query.page
            ? deps.boards.page(ownPersonaReadActor(headers), audience, {
                after: query.after,
                limit: query.limit,
              })
            : deps.boards.list(ownPersonaReadActor(headers), audience),
        { query: PensaBoardListQuerySchema },
      )
      // As dúvidas em aberto (Arquiteto: "Para retomar" e "Dúvidas em aberto"). Antes de `/:boardId`.
      .get('/open-questions', ({ headers }) =>
        deps.boards.openQuestions(ownPersonaReadActor(headers), audience),
      )
      .get(
        '/:boardId',
        ({ headers, params }) =>
          deps.boards.get(ownPersonaReadActor(headers), audience, params.boardId),
        { params },
      )
      .get(
        '/:boardId/versions',
        ({ headers, params }) =>
          deps.boards.history(ownPersonaReadActor(headers), audience, params.boardId),
        { params },
      )
      .get(
        '/:boardId/versions/:revision',
        ({ headers, params }) =>
          deps.boards.version(
            ownPersonaReadActor(headers),
            audience,
            params.boardId,
            params.revision,
          ),
        {
          params: z.strictObject({
            boardId: z.uuid(),
            revision: z.coerce.number().int().positive().max(2147483647),
          }),
        },
      )
      .put(
        '/:boardId',
        ({ headers, params, body }) =>
          deps.boards.save(ownPersonaActor(headers), audience, params.boardId, body),
        { params, body: PensaBoardSaveSchema },
      )
      .delete(
        '/:boardId',
        ({ headers, params }) =>
          deps.boards.delete(ownPersonaActor(headers), audience, params.boardId),
        { params },
      )
  )
}

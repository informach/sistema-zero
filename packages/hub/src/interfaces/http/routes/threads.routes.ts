import { Elysia } from 'elysia'
import type { ResolveHubGeneralActorService } from '../../../application/access/resolve-general-actor.service'
import { decodeCursor } from '../../../application/cursor'
import type { ThreadService } from '../../../application/threads/thread.service'
import { assertInternalCaller, resolveActor } from '../auth'
import {
  CommentListQuery,
  CreateCommentBody,
  CreateThreadBody,
  EditBody,
  IdParams,
  ThreadListQuery,
} from '../dtos'

const DEFAULT_LIMIT = 50
const MAX_LIMIT = 100

function clampLimit(limit: number | undefined): number {
  if (limit === undefined) return DEFAULT_LIMIT
  return Math.min(Math.max(1, limit), MAX_LIMIT)
}

export interface ThreadsRoutesDeps {
  actors: ResolveHubGeneralActorService
  threads: ThreadService
  internalToken?: string
}

/**
 * Rotas de TÓPICOS e COMENTÁRIOS do aluno. JWT + conta ativa garantidos pelo
 * gateway; aqui exigimos o `x-internal-token` e resolvemos o ator dos headers.
 */
export function threadsRoutes(deps: ThreadsRoutesDeps) {
  return (
    new Elysia()
      .onBeforeHandle(async ({ headers }) =>
        assertInternalCaller(headers['x-internal-token'], deps.internalToken),
      )
      .get(
        '/hub/channels/:id/threads',
        async ({ headers, params, query }) =>
          deps.threads.listThreads(
            await deps.actors.resolve(resolveActor(headers)),
            params.id,
            decodeCursor(query.cursor),
            clampLimit(query.limit),
            query.challenge ?? null,
            query.sort ?? 'activity',
            // Lote 17: os filtros do mural da instituição (o ano e "Os meus").
            {
              ...(query.origin ? { origin: query.origin } : {}),
              grade: query.grade ?? null,
              mine: query.mine === '1',
              ...(query.authors !== undefined
                ? { authors: query.authors ? query.authors.split(',') : [] }
                : {}),
              primeiroComentario: query.primeiroComentario === '1',
              semResposta: query.semResposta === '1',
            },
          ),
        { params: IdParams, query: ThreadListQuery },
      )
      .post(
        '/hub/channels/:id/threads',
        async ({ headers, params, body, set }) => {
          set.status = 201
          return deps.threads.createThread(
            await deps.actors.resolve(resolveActor(headers)),
            params.id,
            body,
          )
        },
        { params: IdParams, body: CreateThreadBody },
      )
      // Tópicos do PRÓPRIO aluno (sino "novas respostas") — literal, não colide com
      // `/hub/threads/:id`. Só devolve os próprios → sem redação a fazer.
      .get('/hub/my-threads', async ({ headers }) =>
        deps.threads.listMyThreads(await deps.actors.resolve(resolveActor(headers))),
      )
      .get(
        '/hub/threads/:id',
        async ({ headers, params }) =>
          deps.threads.getThread(await deps.actors.resolve(resolveActor(headers)), params.id),
        {
          params: IdParams,
        },
      )
      .patch(
        '/hub/threads/:id',
        async ({ headers, params, body }) =>
          deps.threads.editThread(
            await deps.actors.resolve(resolveActor(headers)),
            params.id,
            body.body,
            body.version,
          ),
        { params: IdParams, body: EditBody },
      )
      .get(
        '/hub/threads/:id/comments',
        async ({ headers, params, query }) =>
          deps.threads.listComments(
            await deps.actors.resolve(resolveActor(headers)),
            params.id,
            decodeCursor(query.after),
            clampLimit(query.limit),
            // Mesa da família, lote 5: "Mais recentes" (cursor `before`) e a marca das apagadas.
            {
              ...(query.order ? { order: query.order } : {}),
              ...(query.before !== undefined ? { before: decodeCursor(query.before) } : {}),
              ...(query.apagadas === '1' ? { includeAuthorDeleted: true } : {}),
            },
          ),
        { params: IdParams, query: CommentListQuery },
      )
      .post(
        '/hub/threads/:id/comments',
        async ({ headers, params, body, set }) => {
          set.status = 201
          return deps.threads.createComment(
            await deps.actors.resolve(resolveActor(headers)),
            params.id,
            body,
          )
        },
        { params: IdParams, body: CreateCommentBody },
      )
      .patch(
        '/hub/comments/:id',
        async ({ headers, params, body }) =>
          deps.threads.editComment(
            await deps.actors.resolve(resolveActor(headers)),
            params.id,
            body.body,
            body.version,
          ),
        { params: IdParams, body: EditBody },
      )
      // Mesa da família, lote 5: o AUTOR apaga a própria resposta (apagamento lógico). Devolve a
      // marca (`deleted: true`, sem texto) para a tela trocar no lugar.
      .delete(
        '/hub/comments/:id',
        async ({ headers, params }) =>
          deps.threads.deleteComment(await deps.actors.resolve(resolveActor(headers)), params.id),
        { params: IdParams },
      )
  )
}

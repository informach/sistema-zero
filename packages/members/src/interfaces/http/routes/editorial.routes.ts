import { CONTENT_ROLE_TARGETS } from '@sistemazero/core/editorial'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import type {
  EditorialActor,
  EditorialService,
} from '../../../application/editorial/editorial.service'
import type { EditorialTrackService } from '../../../application/editorial/editorial-track.service'
import { assertInternalCaller, requireAdmin, resolveUserId } from '../auth'

export interface EditorialRoutesDeps {
  editorial: EditorialService
  /** Trilhas editoriais (Lote 9): gestão da equipe e a leitura publicada da vitrine. */
  tracks: EditorialTrackService
  internalToken: string | undefined
  requireAdminEnabled: boolean
}

export type Headers = Record<string, string | undefined>
const Uuid = t.String({ format: 'uuid' })
/** Corpo validado no serviço pelo schema estrito do Core (campo estranho = 400). */
const Body = t.Unknown()

function decoded(value: string | undefined): string {
  if (!value) return ''
  try {
    return decodeURIComponent(value).trim()
  } catch {
    return value.trim()
  }
}

/**
 * A sessão própria da equipe. Atendimento em nome de outra pessoa nem sessão de criança mexem na
 * esteira: o nome de quem marcou cada conferência precisa ser de quem estava ali.
 */
export function editorialActor(headers: Headers, requireAdminEnabled: boolean): EditorialActor {
  requireAdmin(headers, requireAdminEnabled)
  if (
    [
      'x-auth-impersonator-id',
      'x-auth-impersonation-mode',
      'x-auth-kids-context',
      'x-auth-kids-session-id',
      'x-auth-desktop-device-id',
      'x-auth-account-id',
    ].some((key) => headers[key] !== undefined)
  )
    throw new ForbiddenError('Use a sua própria sessão da equipe.')
  const userId = resolveUserId(headers)
  const name = decoded(headers['x-auth-user-name']).slice(0, 120)
  if (!name) throw new UnauthorizedError('Entre novamente com sua conta da equipe.')
  return { userId, name, role: headers['x-auth-user-role'] ?? '' }
}

/** Publicação (melhoria do admin, Lote 8): esteira, qualificação e quem faz cada conteúdo. */
export function editorialRoutes(deps: EditorialRoutesDeps) {
  const actor = (headers: Headers) => editorialActor(headers, deps.requireAdminEnabled)
  return (
    new Elysia({ name: 'editorial' })
      .onRequest(({ set }) => {
        set.headers['cache-control'] = 'private, no-store'
      })
      .onTransform(({ headers }) => {
        if (!deps.internalToken?.trim())
          throw new UnauthorizedError('Origem interna não configurada.')
        assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      })
      .get('/members/admin/editorial/items', ({ headers }) => {
        actor(headers)
        return deps.editorial.list()
      })
      .post(
        '/members/admin/editorial/items',
        ({ headers, body, set }) => {
          set.status = 201
          return deps.editorial.create(actor(headers), body)
        },
        { body: Body },
      )
      .get(
        '/members/admin/editorial/items/:id',
        ({ headers, params }) => {
          actor(headers)
          return deps.editorial.get(params.id)
        },
        { params: t.Object({ id: Uuid }) },
      )
      .patch(
        '/members/admin/editorial/items/:id',
        ({ headers, params, body }) => deps.editorial.update(actor(headers), params.id, body),
        { params: t.Object({ id: Uuid }), body: Body },
      )
      .put(
        '/members/admin/editorial/items/:id/checks/:key',
        ({ headers, params, body }) =>
          deps.editorial.setCheck(actor(headers), params.id, params.key, body),
        {
          params: t.Object({ id: Uuid, key: t.String({ pattern: '^[a-z_]{1,40}$' }) }),
          body: Body,
        },
      )
      .get(
        '/members/admin/content-roles',
        ({ headers, query }) => {
          actor(headers)
          return deps.editorial.contentRoles(query.targetKind, query.targetId)
        },
        {
          query: t.Object(
            {
              targetKind: t.UnionEnum([...CONTENT_ROLE_TARGETS]),
              targetId: Uuid,
            },
            { additionalProperties: false },
          ),
        },
      )
      .put(
        '/members/admin/content-roles',
        ({ headers, body }) => deps.editorial.replaceContentRoles(actor(headers), body),
        { body: Body },
      )
      .get('/members/admin/editorial/tracks', ({ headers }) => {
        actor(headers)
        return deps.tracks.list()
      })
      .post(
        '/members/admin/editorial/tracks',
        ({ headers, body, set }) => {
          set.status = 201
          return deps.tracks.create(actor(headers), body)
        },
        { body: Body },
      )
      .patch(
        '/members/admin/editorial/tracks/:id',
        ({ headers, params, body }) => deps.tracks.update(actor(headers), params.id, body),
        { params: t.Object({ id: Uuid }), body: Body },
      )
      // Rota própria (fora de `tracks/:id`): troca a ordem inteira das trilhas de um público.
      .put(
        '/members/admin/editorial/track-order',
        ({ headers, body }) => deps.tracks.reorder(actor(headers), body),
        { body: Body },
      )
      .get(
        '/members/admin/editorial/tracks/:id/stats',
        ({ headers, params }) => {
          actor(headers)
          return deps.tracks.stats(params.id)
        },
        { params: t.Object({ id: Uuid }) },
      )
      // A vitrine: só trilhas ativas, só cursos publicados. Qualquer sessão com conta lê.
      .get(
        '/members/tracks',
        ({ headers, query }) => {
          resolveUserId(headers)
          // A sessão da criança lê só as trilhas do Kids.
          if (headers['x-auth-kids-context'] === 'student' && query.audience !== 'kids')
            throw new ForbiddenError('Estas trilhas não são da sua plataforma.')
          return deps.tracks.published(query.audience)
        },
        {
          query: t.Object(
            { audience: t.UnionEnum(['kids', 'adult']) },
            { additionalProperties: false },
          ),
        },
      )
  )
}

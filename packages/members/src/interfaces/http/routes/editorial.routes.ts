import { CONTENT_ROLE_TARGETS } from '@sistemazero/core/editorial'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import type {
  EditorialActor,
  EditorialService,
} from '../../../application/editorial/editorial.service'
import { assertInternalCaller, requireAdmin, resolveUserId } from '../auth'

export interface EditorialRoutesDeps {
  editorial: EditorialService
  internalToken: string | undefined
  requireAdminEnabled: boolean
}

type Headers = Record<string, string | undefined>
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
function editorialActor(headers: Headers, requireAdminEnabled: boolean): EditorialActor {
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
  return new Elysia({ name: 'editorial' })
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
}

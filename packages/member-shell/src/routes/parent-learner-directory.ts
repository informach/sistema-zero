import { FamilyPageRequestSchema } from '@sistemazero/core/family-identity'
import {
  ParentLearnerDirectoryEntrySchema,
  ParentLearnerDirectoryPageSchema,
  parentDirectoryProfileId,
} from '@sistemazero/core/family-identity/parent-directory'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'
import {
  parentRequestError as error,
  readParentDocumentSession,
  privateParentResponse as response,
} from './parent-document-session'

type Gateway = (path: string, options: CallOpts) => Promise<GatewayResponse>
type Context = { params: Promise<{ id: string }> }

function unavailable() {
  return error('FAMILY_AUTHORITY_UNAVAILABLE', 'Não conseguimos consultar as crianças agora.', 503)
}

function upstream(result: GatewayResponse) {
  if (result.status === 401)
    return error('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
  if (result.status === 403)
    return error('FORBIDDEN', 'Esta consulta não está disponível nesta sessão.', 403)
  const body = result.body
  const code =
    typeof body === 'object' &&
    body !== null &&
    'error' in body &&
    typeof body.error === 'object' &&
    body.error !== null &&
    'code' in body.error
      ? body.error.code
      : null
  if (result.status === 404 && code === 'PROFILE_NOT_FOUND')
    return error('PROFILE_NOT_FOUND', 'Este perfil não está disponível nesta sessão.', 404)
  return unavailable()
}

/** Private parent directory, not financial profile eligibility or a learner access decision. */
export function createParentLearnerDirectoryRoutes(
  session: Pick<SessionModule, 'getSession'>,
  gateway: Gateway,
) {
  async function load(request: Request, path: string) {
    try {
      const result = await gateway(path, { signal: request.signal, timeoutMs: 10_000 })
      request.signal.throwIfAborted()
      return result
    } catch {
      request.signal.throwIfAborted()
      return unavailable()
    }
  }
  return {
    list: {
      GET: async (request: Request) => {
        const parent = await readParentDocumentSession(session, request)
        if (parent instanceof Response) return parent
        const query = new URL(request.url).searchParams
        if (
          [...query.keys()].some(
            (key) => !['limit', 'after'].includes(key) || query.getAll(key).length !== 1,
          )
        )
          return error('VALIDATION_ERROR', 'A consulta das crianças é inválida.', 400)
        const rawLimit = query.get('limit') ?? '25'
        const page = FamilyPageRequestSchema.safeParse({
          limit: /^[1-9]\d{0,2}$/.test(rawLimit) ? Number(rawLimit) : null,
          after: query.get('after') ?? null,
        })
        if (!page.success)
          return error('VALIDATION_ERROR', 'A consulta das crianças é inválida.', 400)
        const params = new URLSearchParams({ limit: String(page.data.limit) })
        if (page.data.after) params.set('after', page.data.after)
        const result = await load(request, `/auth/parents/learners?${params}`)
        if (result instanceof Response) return result
        if (result.status !== 200) return upstream(result)
        const parsed = ParentLearnerDirectoryPageSchema.safeParse(result.body)
        if (!parsed.success || parsed.data.profiles.length > page.data.limit) return unavailable()
        const after = page.data.after
        if (after && parsed.data.profiles.some((entry) => parentDirectoryProfileId(entry) <= after))
          return unavailable()
        return response(parsed.data)
      },
    },
    profile: {
      GET: async (request: Request, context: Context) => {
        const parent = await readParentDocumentSession(session, request)
        if (parent instanceof Response) return parent
        const id = IdentityUuidSchema.safeParse((await context.params).id)
        if (!id.success)
          return error('VALIDATION_ERROR', 'A consulta deste perfil é inválida.', 400)
        const result = await load(request, `/auth/parents/learners/${id.data}`)
        if (result instanceof Response) return result
        if (result.status !== 200) return upstream(result)
        const parsed = ParentLearnerDirectoryEntrySchema.safeParse(result.body)
        if (!parsed.success || parentDirectoryProfileId(parsed.data) !== id.data)
          return unavailable()
        return response(parsed.data)
      },
    },
  }
}

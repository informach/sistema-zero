import 'server-only'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { NativeFreeReplies } from '@sistemazero/member-shell/server/native-free-creations-wire'
import { shell } from '@/server/shell-context'
import { getCreativeToolsState } from './creative-tools'
import { homeRequest } from './home-request'

/**
 * A mesma fonte das galerias das ferramentas. A lista antiga pode responder 200 e zero
 * itens depois da migração. Só a leitura de acesso da sessão decide a fonte.
 */
export async function readAccountCreations(
  session: SessionUser | null,
  tool: 'pinta' | 'molda' | 'studio' | 'sonora',
  cursor?: string,
) {
  const state = await getCreativeToolsState()
  if (
    !session ||
    state.kind !== 'ready' ||
    state.session.id !== session.id ||
    state.creationSource === 'migrating'
  )
    return { status: 503, body: null }
  if (state.creationSource !== 'canonical_subject')
    return cursor
      ? shell.members.listCreations(tool, { cursor, limit: 24 })
      : shell.members.listCreationsReadonly(tool)
  const { request, routes } = await adultCreationRoutes(session)
  const params = new URLSearchParams({ limit: '24' })
  if (cursor) params.set('cursor', cursor)
  const req = request(`/api/criacoes/livres/${tool}?${params}`)
  const response = await routes.nativeFreeList.GET(req, { params: Promise.resolve({ tool }) })
  const body: unknown = await response.json()
  if (!response.ok) return { status: response.status, body: null, problem: body }
  const parsed = NativeFreeReplies.list.shape.result.safeParse(body)
  return parsed.success ? { status: 200, body: parsed.data } : { status: 502, body: null }
}

export async function adultCreationRoutes(session: SessionUser) {
  const [base, routes] = await Promise.all([
    homeRequest(session),
    import('@/server/shell').then((m) => m.shell.routes),
  ])
  const headers = new Headers(base.headers)
  headers.set('x-sz-viewer', session.id)
  headers.set('x-sz-viewer-audience', 'adult')
  return { routes, request: (path: string) => new Request(new URL(path, base.url), { headers }) }
}

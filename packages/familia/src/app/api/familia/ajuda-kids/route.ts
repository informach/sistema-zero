import { replyAccessSchema } from '@sistemazero/core/family-identity/access-help'
import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import { isSameOriginRequest } from '@sistemazero/member-shell/lib/csrf'
import { isOwnCheckoutSession } from '@/server/own-checkout'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

const headers = { 'cache-control': 'private, no-store' }
async function handle(request: Request) {
  const session = await getSession()
  const error = (status: number) => new Response(null, { status, headers })
  if (!isOwnCheckoutSession(session)) return error(403)
  const page = request.headers.get('x-sz-session')
  if (page !== null && page !== session.regularSessionId)
    return Response.json({ error: { code: 'SESSION_CHANGED' } }, { status: 409, headers })
  const url = new URL(request.url)
  if (request.method === 'GET' && url.searchParams.has('perfis')) {
    const dir = await readParentLearnerDirectory()
    if (dir.kind !== 'ok') return error(503)
    return Response.json(
      {
        profiles: dir.value.flatMap((item) =>
          item.kind === 'guarded_profile' &&
          !item.profile.guardian.permissions.includes('organize_activities')
            ? []
            : [
                {
                  id: parentDirectoryProfileId(item),
                  name: item.kind === 'guarded_profile' ? item.profile.label : item.profile.name,
                },
              ],
        ),
      },
      { headers },
    )
  }
  const post = request.method === 'POST'
  if (
    post &&
    (!isSameOriginRequest({
      secFetchSite: request.headers.get('sec-fetch-site'),
      origin: request.headers.get('origin'),
      host: request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? url.host,
    }) ||
      request.headers.get('x-sz-viewer') !== session.id ||
      !request.headers.get('content-type')?.startsWith('application/json'))
  )
    return error(403)
  const body = post ? replyAccessSchema.safeParse(await request.json().catch(() => null)) : null
  if (body && !body.success) return error(400)
  const response = await shell.gateway
    .gatewayFetch<{ items: unknown[] }>('/auth/family/access-help', {
      method: post ? 'POST' : 'GET',
      body: body?.data,
      signal: request.signal,
    })
    .catch(() => null)
  if (!response || response.status !== 200 || !Array.isArray(response.body?.items))
    return error(response?.status === 403 ? 403 : 503)
  return Response.json({ items: response.body.items, viewer: session.id }, { headers })
}
export const GET = handle
export const POST = handle

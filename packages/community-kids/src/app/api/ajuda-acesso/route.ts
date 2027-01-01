import { askAccessSchema, type HelpStatus } from '@sistemazero/core/family-identity/access-help'
import { isSameOriginRequest } from '@sistemazero/member-shell/lib/csrf'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

const headers = { 'cache-control': 'private, no-store' }
async function handle(request: Request) {
  const session = await getSession()
  const error = (status: number) => new Response(null, { status, headers })
  if (
    !session?.activeProfile ||
    session.act ||
    session.kids?.kind !== 'student' ||
    session.kids.sessionId !== request.headers.get('x-sz-session')
  )
    return error(403)
  const post = request.method === 'POST'
  if (
    post &&
    (!isSameOriginRequest({
      secFetchSite: request.headers.get('sec-fetch-site'),
      origin: request.headers.get('origin'),
      host:
        request.headers.get('x-forwarded-host') ??
        request.headers.get('host') ??
        new URL(request.url).host,
    }) ||
      !request.headers.get('content-type')?.startsWith('application/json'))
  )
    return error(403)
  const input = post ? askAccessSchema.safeParse(await request.json().catch(() => null)) : null
  if (input && !input.success) return error(400)
  const r = await shell.gateway
    .gatewayFetch<HelpStatus>('/auth/kids/access-help', {
      method: post ? 'POST' : 'GET',
      body: input?.data,
      signal: request.signal,
    })
    .catch(() => null)
  if (r?.status === 403) return error(403)
  if (r?.status !== 200 || !r.body?.state) return error(503)
  return Response.json(r.body, { headers })
}
export const GET = handle
export const POST = handle

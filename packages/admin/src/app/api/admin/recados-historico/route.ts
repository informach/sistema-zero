import { IdentityUuidSchema, TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import { historyPath } from '@/lib/recados-historico'
import { forwardUpstream } from '@/server/forward'
import { type GatewayResponse, gatewayFetch } from '@/server/gateway'
import { getSession } from '@/server/session'

const base = '/members/admin/conversation-history'
const headers = { 'cache-control': 'private, no-store' }
async function requestHistory(request: Request) {
  const session = await getSession()
  if (!session || !TEAM_ADMIN_ROLES.some((role) => role === session.role))
    return new Response(null, { status: 403, headers })
  let result: GatewayResponse
  if (request.method === 'GET') {
    const id = new URL(request.url).searchParams.get('plan')
    if (id !== null && !IdentityUuidSchema.safeParse(id).success)
      return new Response(null, { status: 400, headers })
    result = await gatewayFetch(id === null ? base : `${base}/plans/${id}`)
  } else {
    const payload = await request.json().catch(() => null)
    const path = historyPath(payload?.operation)
    if (!path || !payload?.body) return new Response(null, { status: 400, headers })
    result = await gatewayFetch(path, { method: 'POST', body: payload.body })
  }
  const response = forwardUpstream(result)
  response.headers.set('cache-control', headers['cache-control'])
  return response
}

export { requestHistory as GET, requestHistory as POST }

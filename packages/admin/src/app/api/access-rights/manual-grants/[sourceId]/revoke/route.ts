import { revokeManualAccess } from '@/server/access-rights'
import { forwardUpstream } from '@/server/forward'

export async function POST(request: Request, context: { params: Promise<{ sourceId: string }> }) {
  const { sourceId } = await context.params
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await revokeManualAccess(sourceId, body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

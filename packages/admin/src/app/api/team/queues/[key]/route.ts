import { forwardUpstream } from '@/server/forward'
import { saveTeamQueue } from '@/server/team'

export async function PUT(request: Request, context: { params: Promise<{ key: string }> }) {
  const { key } = await context.params
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await saveTeamQueue(key, body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

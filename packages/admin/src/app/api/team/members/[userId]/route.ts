import { forwardUpstream } from '@/server/forward'
import { saveTeamMember } from '@/server/team'

export async function PUT(request: Request, context: { params: Promise<{ userId: string }> }) {
  const { userId } = await context.params
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await saveTeamMember(userId, body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

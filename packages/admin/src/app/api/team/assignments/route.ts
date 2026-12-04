import { forwardUpstream } from '@/server/forward'
import { saveTeamAssignment } from '@/server/team'

export async function PUT(request: Request) {
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await saveTeamAssignment(body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

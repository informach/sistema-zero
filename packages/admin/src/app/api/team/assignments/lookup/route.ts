import { forwardUpstream } from '@/server/forward'
import { lookupTeamAssignments } from '@/server/team'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await lookupTeamAssignments(body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

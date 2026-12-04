import { forwardUpstream } from '@/server/forward'
import { listTeamMembers } from '@/server/team'

export const dynamic = 'force-dynamic'

export async function GET() {
  const result = forwardUpstream(await listTeamMembers())
  result.headers.set('cache-control', 'private, no-store')
  return result
}

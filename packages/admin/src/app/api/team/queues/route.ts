import { forwardUpstream } from '@/server/forward'
import { listTeamQueues } from '@/server/team'

export const dynamic = 'force-dynamic'

export async function GET() {
  const result = forwardUpstream(await listTeamQueues())
  result.headers.set('cache-control', 'private, no-store')
  return result
}

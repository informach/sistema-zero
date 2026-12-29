import { forwardUpstream } from '@/server/forward'
import { addTeamAbsence, listTeamAbsences } from '@/server/team'

export const dynamic = 'force-dynamic'

export async function GET() {
  const result = forwardUpstream(await listTeamAbsences())
  result.headers.set('cache-control', 'private, no-store')
  return result
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await addTeamAbsence(body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

import { forwardUpstream } from '@/server/forward'
import { removeTeamAbsence } from '@/server/team'

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const result = forwardUpstream(await removeTeamAbsence(id))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

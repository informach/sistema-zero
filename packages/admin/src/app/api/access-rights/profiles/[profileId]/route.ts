import { readProfileAccess } from '@/server/access-rights'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'
export async function GET(_request: Request, context: { params: Promise<{ profileId: string }> }) {
  const { profileId } = await context.params
  const result = forwardUpstream(await readProfileAccess(profileId))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

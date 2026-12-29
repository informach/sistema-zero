import { getFamilyOfUser } from '@/server/families'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'

export async function GET(_request: Request, context: { params: Promise<{ userId: string }> }) {
  const { userId } = await context.params
  const result = forwardUpstream(await getFamilyOfUser(userId))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

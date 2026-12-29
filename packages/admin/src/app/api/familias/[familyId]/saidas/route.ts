import { getFamilyEarlyExits } from '@/server/families'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'

export async function GET(_request: Request, context: { params: Promise<{ familyId: string }> }) {
  const { familyId } = await context.params
  const result = forwardUpstream(await getFamilyEarlyExits(familyId))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

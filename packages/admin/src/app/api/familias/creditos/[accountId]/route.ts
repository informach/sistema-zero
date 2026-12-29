import { getAccountCredits } from '@/server/families'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'

export async function GET(_request: Request, context: { params: Promise<{ accountId: string }> }) {
  const { accountId } = await context.params
  const result = forwardUpstream(await getAccountCredits(accountId))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

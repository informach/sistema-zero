import { readFamilyPricingState } from '@/server/family-catalog'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'
export async function GET(request: Request) {
  const query = Object.fromEntries(new URL(request.url).searchParams)
  delete query.audience
  const result = forwardUpstream(await readFamilyPricingState(query))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

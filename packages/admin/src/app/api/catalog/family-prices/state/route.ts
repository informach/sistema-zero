import { readFamilyPricingState } from '@/server/family-catalog'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'
export async function GET() {
  const result = forwardUpstream(await readFamilyPricingState())
  result.headers.set('cache-control', 'private, no-store')
  return result
}

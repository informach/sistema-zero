import { readFamilyPreparedPricing } from '@/server/family-catalog'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'
export async function GET() {
  const result = forwardUpstream(await readFamilyPreparedPricing())
  result.headers.set('cache-control', 'private, no-store')
  return result
}

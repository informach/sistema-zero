import { readFamilyCatalogSource } from '@/server/family-catalog'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'
export async function GET() {
  const result = forwardUpstream(await readFamilyCatalogSource())
  result.headers.set('cache-control', 'private, no-store')
  return result
}

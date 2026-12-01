import { readLegacyInventory } from '@/server/access-rights'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'
export async function GET() {
  const result = forwardUpstream(await readLegacyInventory())
  result.headers.set('cache-control', 'private, no-store')
  return result
}

import { getCreationCutInventory } from '@/server/creation-cut'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'
export async function GET() {
  const result = forwardUpstream(await getCreationCutInventory())
  result.headers.set('cache-control', 'private, no-store')
  return result
}

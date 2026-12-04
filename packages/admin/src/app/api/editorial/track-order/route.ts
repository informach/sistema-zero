import { reorderEditorialTracks } from '@/server/editorial'
import { forwardUpstream } from '@/server/forward'

/** A ordem inteira das trilhas de um público, numa operação só. */
export async function PUT(request: Request) {
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await reorderEditorialTracks(body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

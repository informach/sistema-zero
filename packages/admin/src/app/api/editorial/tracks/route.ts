import { createEditorialTrack, listEditorialTracks } from '@/server/editorial'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'

/** Trilhas editoriais (melhoria do admin, Lote 9): a lista e uma trilha nova. */
export async function GET() {
  const result = forwardUpstream(await listEditorialTracks())
  result.headers.set('cache-control', 'private, no-store')
  return result
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await createEditorialTrack(body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

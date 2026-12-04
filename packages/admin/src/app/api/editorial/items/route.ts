import { createEditorialItem, listEditorialItems } from '@/server/editorial'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'

/** Publicação (melhoria do admin, Lote 8): o quadro da esteira e um item novo na pauta. */
export async function GET() {
  const result = forwardUpstream(await listEditorialItems())
  result.headers.set('cache-control', 'private, no-store')
  return result
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await createEditorialItem(body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}

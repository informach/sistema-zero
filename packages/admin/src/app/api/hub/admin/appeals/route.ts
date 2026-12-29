import { parseLimit, parseOffset } from '@/lib/list-params'
import { forwardUpstream } from '@/server/forward'
import { listAppeals } from '@/server/hub'

/** Pedidos de revisão da comunidade (Famílias e Escolas, lote 7). */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const audience = searchParams.get('audience')
  return forwardUpstream(
    await listAppeals({
      spaceId: searchParams.get('spaceId') ?? undefined,
      audience: audience === 'kids' || audience === 'adult' ? audience : undefined,
      status: searchParams.get('status') ?? undefined,
      limit: parseLimit(searchParams.get('limit')),
      offset: parseOffset(searchParams.get('offset')),
    }),
  )
}

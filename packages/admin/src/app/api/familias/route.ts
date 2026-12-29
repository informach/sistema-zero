import { parseLimit, parseOffset } from '@/lib/list-params'
import { searchFamilies } from '@/server/families'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'

/** Busca única de famílias (responsável, criança, apelido ou número de pedido). */
export async function GET(request: Request) {
  const search = new URL(request.url).searchParams
  const q = search.get('q')?.trim().slice(0, 120) || null
  const result = forwardUpstream(
    await searchFamilies({
      q,
      limit: Math.min(parseLimit(search.get('limit')) || 20, 50),
      offset: parseOffset(search.get('offset')) ?? 0,
    }),
  )
  result.headers.set('cache-control', 'private, no-store')
  return result
}
